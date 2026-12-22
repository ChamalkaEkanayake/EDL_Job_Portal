
import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  Bell,
  BellOff,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  FileText,
  UserCheck,
  Building,
  Shield,
  HelpCircle,
  LayoutDashboard,
  AlertTriangle,
  LifeBuoy,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useMaintenance } from '../../contexts/useMaintenance';
import { useTheme } from '../../contexts/useTheme';
import { translateBreadcrumbSegment } from '../../i18n/helpers';
import { EdlJobPortalLogo } from '../common/EdlJobPortalLogo';
import { MaintenanceCountdownBanner, MaintenanceLockScreen } from '../common/MaintenanceUI';
import { SeasonalGreetingPill } from '../common/SeasonalOrnaments';
import { LanguageSelector } from '../common/LanguageSelector';
import { NotificationModal } from './NotificationModal';
import { ProfileMenu } from './ProfileMenu';
import { GlobalQuickSearch } from './GlobalQuickSearch';
import { ApplicantAiAssistant } from '../applicant/ApplicantAiAssistant';
import { ThemeBanner } from '../theme/ThemeBanner';
import {
  subscribeForegroundFcmMessages,
  syncFcmTokenSilentlyIfPermitted,
  type ForegroundPushMessage,
} from '../../utils/firebaseMessaging';
import {
  getPortalSettings,
  getSystemUsers,
  getNotificationsForUser,
  getNotificationPreferences,
  syncSavedVacancyDeadlineNotifications,
  hydratePortalFromBackend,
  isPortalHydrated,
  PORTAL_DATA_SYNCED_EVENT,
  NOTIFICATIONS_UPDATED_EVENT,
} from '../../utils/portalStorage';
import { startPortalRealtime } from '../../utils/realtimeClient';
import type { UserRole } from '../../types';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

export const DashboardLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { currentUser, logout } = useAuth();
  const { t } = useLanguage();
  const { status: maintenanceStatus } = useMaintenance();
  const { isEffectiveDark, togglePersonalDarkMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const wasMaintenanceLockedRef = React.useRef(false);

  // Persist sidebar collapsed state in localStorage (expanded by default so categories are visible)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('edl_sidebar_collapsed') ?? localStorage.getItem('ceb_sidebar_collapsed');
    return saved !== null ? saved === 'true' : false;
  });
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const canToggleFullscreen =
    typeof document !== 'undefined' &&
    Boolean(document.fullscreenEnabled ?? document.documentElement?.requestFullscreen);

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser-blocked fullscreen transitions
    }
  };

  const [notifsEnabled, setNotifsEnabled] = useState<boolean>(
    () => getNotificationPreferences(currentUser?.email).enabled
  );
  const [unreadCount, setUnreadCount] = useState<number>(() =>
    getNotificationsForUser(currentUser?.role, currentUser?.email).filter((n) => !n.isRead).length
  );
  const [foregroundPushToast, setForegroundPushToast] = useState<ForegroundPushMessage | null>(null);
  const [portalReady, setPortalReady] = useState<boolean>(() => isPortalHydrated());

  useEffect(() => {
    let active = true;
    void hydratePortalFromBackend()
      .catch(() => {})
      .finally(() => {
        if (active) setPortalReady(true);
      });
    return () => {
      active = false;
    };
  }, [currentUser?.email]);

  useEffect(() => {
    if (currentUser?.email) {
      void syncFcmTokenSilentlyIfPermitted(currentUser.email, currentUser.role);
    }
  }, [currentUser?.email, currentUser?.role]);

  useEffect(() => {
    let dismissTimer: number | undefined;
    const unsubscribe = subscribeForegroundFcmMessages((msg) => {
      setForegroundPushToast(msg);
      if (dismissTimer) window.clearTimeout(dismissTimer);
      dismissTimer = window.setTimeout(() => setForegroundPushToast(null), 7000);
    });
    return () => {
      unsubscribe();
      if (dismissTimer) window.clearTimeout(dismissTimer);
    };
  }, []);

  useEffect(() => {
    if (!currentUser?.email) return;
    return startPortalRealtime();
  }, [currentUser?.email]);

  const seenNotifIdsRef = React.useRef<Set<string> | null>(null);

  useEffect(() => {
    seenNotifIdsRef.current = null;
  }, [currentUser?.email]);

  useEffect(() => {
    const refreshNotifState = () => {
      if (currentUser?.role === 'APPLICANT' && currentUser?.email) {
        syncSavedVacancyDeadlineNotifications(currentUser.email);
      }
      const prefs = getNotificationPreferences(currentUser?.email);
      setNotifsEnabled(prefs.enabled);
      const mine = getNotificationsForUser(currentUser?.role, currentUser?.email);
      setUnreadCount(prefs.enabled ? mine.filter((n) => !n.isRead).length : 0);

      // Real-time in-app toast for notifications that arrived after the first load
      if (isPortalHydrated()) {
        if (seenNotifIdsRef.current === null) {
          seenNotifIdsRef.current = new Set(mine.map((n) => n.id));
        } else if (prefs.enabled) {
          const seen = seenNotifIdsRef.current;
          const fresh = mine.filter((n) => !seen.has(n.id) && !n.isRead);
          mine.forEach((n) => seen.add(n.id));
          if (fresh.length > 0) {
            const latest = fresh[0];
            setForegroundPushToast({
              title: latest.title,
              body: fresh.length > 1 ? `+${fresh.length - 1} more new notification(s)` : latest.statusTag,
              actionPath: latest.actionPath || '/',
            });
          }
        } else {
          mine.forEach((n) => seenNotifIdsRef.current?.add(n.id));
        }
      }
    };
    refreshNotifState();
    window.addEventListener(PORTAL_DATA_SYNCED_EVENT, refreshNotifState);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, refreshNotifState);
    window.addEventListener('storage', refreshNotifState);
    return () => {
      window.removeEventListener(PORTAL_DATA_SYNCED_EVENT, refreshNotifState);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, refreshNotifState);
      window.removeEventListener('storage', refreshNotifState);
    };
  }, [currentUser?.role, currentUser?.email]);

  useEffect(() => {
    localStorage.setItem('edl_sidebar_collapsed', String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  // Hidden Admin shortcut: press c -> h -> a -> m -> o while holding Ctrl to open /admin/themes
  useEffect(() => {
    if (currentUser?.role !== 'ADMIN') return;
    const secretSeq = ['c', 'h', 'a', 'm', 'o'];
    let seqIndex = 0;
    let resetTimer: number | undefined;

    const resetSeq = () => {
      seqIndex = 0;
      if (resetTimer) {
        window.clearTimeout(resetTimer);
        resetTimer = undefined;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;

      const k = e.key.toLowerCase();
      if (k === 'control' || k === 'shift' || k === 'alt') return;

      if (seqIndex > 0 && k === secretSeq[seqIndex]) {
        e.preventDefault();
        seqIndex += 1;
        if (seqIndex === secretSeq.length) {
          resetSeq();
          navigate('/admin/themes');
          return;
        }
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(resetSeq, 3500);
        return;
      }

      if (k === secretSeq[0]) {
        seqIndex = 1;
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(resetSeq, 3500);
      } else {
        resetSeq();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      resetSeq();
    };
  }, [currentUser?.role, navigate]);

  // Sidebar is "open" when: not collapsed, OR when collapsed but hovered
  const isSidebarOpen = !isSidebarCollapsed || isSidebarHovered;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Dynamic Navigation Items strictly tailored by Role
  const getNavItems = (role?: UserRole): NavItem[] => {
    switch (role) {
      case 'APPLICANT':
        return [
          {
            label: t('nav.applicantOverview'),
            to: '/applicant/dashboard',
            icon: <LayoutDashboard className="w-4 h-4" />,
          },
          {
            label: t('nav.exploreVacancies'),
            to: '/applicant/vacancies',
            icon: <Briefcase className="w-4 h-4" />,
          },
          {
            label: t('nav.myApplications'),
            to: '/applicant/applications',
            icon: <FileText className="w-4 h-4" />,
          },
          {
            label: t('nav.myProfile'),
            to: '/applicant/profile',
            icon: <UserCheck className="w-4 h-4" />,
          },
          {
            label: t('nav.supportHelpdesk'),
            to: '/applicant/support',
            icon: <LifeBuoy className="w-4 h-4" />,
          },
        ];
      case 'HR':
        return [
          {
            label: t('nav.hrDashboard'),
            to: '/hr/dashboard',
            icon: <LayoutDashboard className="w-4 h-4" />,
          },
          {
            label: t('nav.vacancyManagement'),
            to: '/hr/vacancies',
            icon: <Briefcase className="w-4 h-4" />,
          },
          {
            label: t('nav.reviewApplications'),
            to: '/hr/applications',
            icon: <FileText className="w-4 h-4" />,
          },
          {
            label: t('nav.shortlistingBoard'),
            to: '/hr/shortlist',
            icon: <UserCheck className="w-4 h-4" />,
          },
          {
            label: t('nav.supportInbox'),
            to: '/hr/support',
            icon: <LifeBuoy className="w-4 h-4" />,
          },
        ];
      case 'DIRECTOR':
        return [
          {
            label: t('nav.boardDashboard'),
            to: '/director/dashboard',
            icon: <LayoutDashboard className="w-4 h-4" />,
          },
          {
            label: t('nav.shortlistedApps'),
            to: '/director/shortlisted',
            icon: <FileText className="w-4 h-4" />,
          },
          {
            label: t('nav.approvalsRemarks'),
            to: '/director/approvals',
            icon: <Building className="w-4 h-4" />,
          },
        ];
      case 'ADMIN':
        return [
          {
            label: t('nav.adminConsole'),
            to: '/admin/dashboard',
            icon: <LayoutDashboard className="w-4 h-4" />,
          },
          {
            label: t('nav.userManagement'),
            to: '/admin/users',
            icon: <Shield className="w-4 h-4" />,
          },
          {
            label: t('nav.departmentSettings'),
            to: '/admin/departments',
            icon: <Building className="w-4 h-4" />,
          },
          {
            label: t('nav.supportInbox'),
            to: '/admin/support',
            icon: <LifeBuoy className="w-4 h-4" />,
          },
        ];
      default:
        return [
          {
            label: t('nav.dashboard'),
            to: '/applicant/dashboard',
            icon: <LayoutDashboard className="w-4 h-4" />,
          },
        ];
    }
  };

  const navItems = getNavItems(currentUser?.role);

  // Live Cross-Portal Enforcement: Maintenance Mode & Suspended Account checks
  const portalSettings = getPortalSettings();
  const matchedLiveUser = currentUser?.email
    ? getSystemUsers().find((u) => u.email.toLowerCase() === currentUser.email.toLowerCase())
    : undefined;
  const isSuspendedSession = matchedLiveUser?.status === 'Suspended';
  const isBlockedByMaintenance =
    (maintenanceStatus.maintenanceMode || portalSettings.maintenanceMode) &&
    currentUser?.role !== 'ADMIN';

  useEffect(() => {
    const previouslyBlocked = wasMaintenanceLockedRef.current;
    wasMaintenanceLockedRef.current = isBlockedByMaintenance;
    if (previouslyBlocked && !isBlockedByMaintenance && currentUser?.email) {
      void hydratePortalFromBackend().catch(() => {});
    }
  }, [isBlockedByMaintenance, currentUser?.email]);

  if (isSuspendedSession) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="mx-auto flex justify-center">
            <EdlJobPortalLogo size="md" />
          </div>
          <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-rose-50 text-rose-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            {t('nav.accountSuspended')}
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('nav.suspendedMsg')}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('nav.signOut')}</span>
          </button>
        </div>
      </div>
    );
  }

  if (isBlockedByMaintenance) {
    return <MaintenanceLockScreen onLogout={handleLogout} />;
  }

  // Generate localized breadcrumb from path
  const currentPathSegments = location.pathname.split('/').filter(Boolean);
  const breadcrumbSection = translateBreadcrumbSegment(
    t,
    currentPathSegments[0] || 'portal'
  );
  const breadcrumbPage = translateBreadcrumbSegment(
    t,
    currentPathSegments[1] || 'overview'
  );

  return (
    <div className="h-screen overflow-hidden bg-[#e5ecf4] flex flex-col selection:bg-sky-500 selection:text-white">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-300/80 px-4 sm:px-6 py-2.5 flex items-center justify-between shrink-0 z-30 shadow-xs">

        {/* Left: Collapse toggle + Logo + Breadcrumbs */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition cursor-pointer"
            title={t('nav.toggleSidebar')}
          >
            {isSidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>

          <EdlJobPortalLogo size="sm" />

          {/* Breadcrumb: < Section > Page */}
          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-400 pl-3 border-l border-slate-200">
            <span>&lt;</span>
            <span className="font-medium text-slate-600">{breadcrumbSection}</span>
            <span>&gt;</span>
            <span className="font-semibold text-slate-800">{breadcrumbPage}</span>
          </div>
          <SeasonalGreetingPill className="hidden xl:inline-flex" />
        </div>

        {/* Right: Quick Search + Language Switcher + Notifications + User Avatar */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <GlobalQuickSearch />

          {/* Trilingual Language Selector (English / සිංහල / தமிழ்) */}
          <LanguageSelector variant="compact" />

          {/* Fullscreen Toggle Button */}
          {canToggleFullscreen && (
            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              aria-label={isFullscreen ? t('nav.exitFullscreen') : t('nav.enterFullscreen')}
              aria-pressed={isFullscreen}
              title={isFullscreen ? t('nav.exitFullscreen') : t('nav.enterFullscreen')}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                isFullscreen
                  ? 'bg-sky-100 border-sky-300 text-sky-700 hover:bg-sky-200/80'
                  : 'bg-sky-50 border-sky-200/80 text-sky-600 hover:text-sky-700 hover:bg-sky-100/80'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          )}

          {/* Yellow Notification Bell Icon (or Muted BellOff) with Live Unread Badge */}
          <button
            onClick={() => setIsNotifOpen(true)}
            className={`relative p-2 rounded-xl border transition cursor-pointer ${notifsEnabled
              ? 'bg-amber-50 border-amber-200/80 text-amber-500 hover:text-amber-600 hover:bg-amber-100/80'
              : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-200/70'
              }`}
            title={
              notifsEnabled
                ? t('nav.notificationsEnabled')
                : t('nav.notificationsMuted')
            }
          >
            {notifsEnabled ? (
              <Bell className="w-4 h-4 text-amber-500 fill-amber-400/35" />
            ) : (
              <BellOff className="w-4 h-4 text-slate-400" />
            )}
            {notifsEnabled && unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {/* User profile dropdown menu */}
          <ProfileMenu
            currentUser={currentUser}
            navOptions={navItems.map((item) => ({ label: item.label, to: item.to }))}
            isDarkMode={isEffectiveDark}
            onToggleDarkMode={togglePersonalDarkMode}
            onLogout={handleLogout}
          />
        </div>
      </header>

      <MaintenanceCountdownBanner isAdmin={currentUser?.role === 'ADMIN'} />
      <ThemeBanner isAdmin={currentUser?.role === 'ADMIN'} />

      {/* Main Body with Static Sidebar + Scrollable Content */}
      <div className="flex-1 flex min-h-0 overflow-hidden">

        {/* Sidebar wrapper: fixed-width spacer so content area never shifts on hover */}
        <div
          className={`relative shrink-0 h-full transition-all duration-200 ${isSidebarCollapsed ? 'w-16' : 'w-60'
            }`}
        >
          {/* Actual sidebar — distinct cool slate surface contrasting with white cards */}
          <aside
            onMouseEnter={() => setIsSidebarHovered(true)}
            onMouseLeave={() => setIsSidebarHovered(false)}
            className={`absolute inset-y-0 left-0 bg-slate-100 border-r border-slate-300/80 transition-all duration-200 ease-in-out flex flex-col justify-between h-full overflow-x-hidden z-20 ${isNotifOpen ? 'overflow-y-hidden' : 'overflow-y-auto'
              } ${isSidebarOpen ? 'w-60' : 'w-16'
              } ${isSidebarCollapsed && isSidebarHovered ? 'shadow-xl' : ''}`}
          >
            {/* Nav Items */}
            <div className="p-3 space-y-1">
              {isSidebarOpen && (
                <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-500 tracking-wider whitespace-nowrap">
                  {t('nav.recruitmentPortal')}
                </div>
              )}

              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${isActive
                      ? 'bg-white text-sky-700 border border-slate-300/80 border-l-4 border-l-sky-600 shadow-xs font-bold'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
                    } ${!isSidebarOpen ? 'justify-center' : ''}`
                  }
                  title={!isSidebarOpen ? item.label : undefined}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {isSidebarOpen && (
                    <span className="whitespace-nowrap overflow-hidden transition-all duration-150">
                      {item.label}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>

            {/* Sidebar Footer */}
            <div className="p-3 border-t border-slate-300/70 space-y-1">
              {(() => {
                const supportRoute =
                  currentUser?.role === 'APPLICANT'
                    ? '/applicant/support'
                    : currentUser?.role === 'HR'
                      ? '/hr/support'
                      : currentUser?.role === 'ADMIN'
                        ? '/admin/support'
                        : null;
                return isSidebarOpen ? (
                  <button
                    type="button"
                    onClick={() => supportRoute && navigate(supportRoute)}
                    className={`w-full text-left p-2.5 rounded-xl bg-white border border-slate-300/80 shadow-2xs text-[11px] text-slate-600 transition ${
                      supportRoute
                        ? 'hover:border-sky-300 hover:bg-sky-50/40 cursor-pointer'
                        : 'cursor-default'
                    }`}
                  >
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span className="whitespace-nowrap">{t('nav.helpdesk')}</span>
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap">
                      {t('nav.helpdeskContact')}
                    </p>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => supportRoute && navigate(supportRoute)}
                    className="w-full p-2 flex justify-center text-slate-400 hover:text-sky-600 cursor-pointer"
                    title={t('nav.helpSupportTooltip')}
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>
                );
              })()}
            </div>
          </aside>
        </div>

        {/* Page Content Area */}
        <main
          className={`flex-1 p-4 sm:p-6 lg:p-8 [scrollbar-gutter:stable] ${isNotifOpen ? 'overflow-hidden' : 'overflow-y-auto'
            }`}
        >
          <div className="max-w-7xl mx-auto">
            {portalReady ? (
              children ?? <Outlet />
            ) : (
              <div className="min-h-[55vh] flex flex-col items-center justify-center gap-3 text-slate-500">
                <div className="w-8 h-8 rounded-full border-3 border-sky-200 border-t-sky-600 animate-spin" />
                <p className="text-xs font-semibold">{t('nav.loadingPortalData')}</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Notification Center Modal */}
      <NotificationModal isOpen={isNotifOpen} onClose={() => setIsNotifOpen(false)} />

      {/* Applicant-only AI Assistant */}
      {currentUser?.role === 'APPLICANT' && <ApplicantAiAssistant />}

      {/* Live Foreground FCM Push Toast */}
      {foregroundPushToast && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm w-full bg-white rounded-2xl shadow-xl border border-sky-200 p-4 flex items-start gap-3">
          <img
            src="/push-icon.png"
            alt="EDL Job Portal"
            className="w-9 h-9 rounded-xl border border-sky-200 shrink-0 object-cover"
          />
          <button
            type="button"
            onClick={() => {
              const path = foregroundPushToast.actionPath;
              setForegroundPushToast(null);
              if (path) navigate(path);
            }}
            className="flex-1 text-left min-w-0 cursor-pointer"
          >
            <p className="text-[10px] font-bold uppercase tracking-wide text-sky-600">EDL Job Portal</p>
            <p className="text-xs font-bold text-slate-900 line-clamp-1">
              {foregroundPushToast.title}
            </p>
            {foregroundPushToast.body && (
              <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                {foregroundPushToast.body}
              </p>
            )}
            <span className="inline-block text-[10px] font-semibold text-sky-600 mt-1">
              {t('nav.clickToView')}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setForegroundPushToast(null)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label={t('nav.dismissNotification')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
