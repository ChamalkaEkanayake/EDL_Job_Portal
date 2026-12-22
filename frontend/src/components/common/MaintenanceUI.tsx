import React, { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EdlJobPortalLogo } from './EdlJobPortalLogo';
import { formatMaintenanceCountdown, useMaintenance } from '../../contexts/useMaintenance';
import { useTheme } from '../../contexts/useTheme';

function getLiquidGlassPillStyle(
  isDark: boolean,
  accent: 'amber' | 'rose'
): React.CSSProperties {
  const accentGlow =
    accent === 'rose' ? 'rgba(244, 63, 94, 0.18)' : 'rgba(245, 158, 11, 0.18)';
  const lightTint =
    accent === 'rose' ? 'rgba(255, 241, 242, 0.48)' : 'rgba(255, 251, 235, 0.48)';

  if (isDark) {
    return {
      background:
        'linear-gradient(135deg, rgba(15, 23, 42, 0.68) 0%, rgba(30, 41, 59, 0.50) 58%, rgba(15, 23, 42, 0.64) 100%)',
      backdropFilter: 'blur(18px) saturate(180%)',
      WebkitBackdropFilter: 'blur(18px) saturate(180%)',
      border: '1px solid rgba(255, 255, 255, 0.18)',
      boxShadow: `0 10px 30px -6px rgba(2, 6, 23, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.24), inset 0 -1px 1px ${accentGlow}`,
    };
  }

  return {
    background: `linear-gradient(135deg, rgba(255, 255, 255, 0.66) 0%, rgba(255, 255, 255, 0.34) 55%, ${lightTint} 100%)`,
    backdropFilter: 'blur(18px) saturate(185%)',
    WebkitBackdropFilter: 'blur(18px) saturate(185%)',
    border: '1px solid rgba(255, 255, 255, 0.72)',
    boxShadow: `0 8px 28px -6px rgba(15, 23, 42, 0.16), inset 0 1px 1px rgba(255, 255, 255, 0.92), inset 0 -1px 1px ${accentGlow}`,
  };
}

function formatLocalDateTime(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Persistent top banner shown across portals when maintenance is scheduled (with a live
 * countdown warning) or when an Admin is operating inside active maintenance mode.
 */
export const MaintenanceCountdownBanner: React.FC<{ isAdmin?: boolean }> = ({
  isAdmin = false,
}) => {
  const { status, remainingToStartMs, remainingToEndMs, endOrCancelMaintenance } =
    useMaintenance();
  const { isEffectiveDark } = useTheme();
  const [ending, setEnding] = useState(false);

  if (status.state === 'ONLINE') {
    return null;
  }

  if (status.state === 'MAINTENANCE' && !isAdmin) {
    return null;
  }

  const handleQuickEnd = async () => {
    setEnding(true);
    try {
      await endOrCancelMaintenance();
    } finally {
      setEnding(false);
    }
  };

  if (status.state === 'MAINTENANCE' && isAdmin) {
    return (
      <>
        {status.showBanner && (
          <div className="bg-rose-700 text-white px-4 py-1.5 border-b border-rose-800 shrink-0 z-30">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-200 shrink-0" />
                <span className="font-medium truncate">
                  {status.message ||
                    'Maintenance Mode active — non-admin access is temporarily locked.'}
                </span>
              </div>
              <Link
                to="/admin/dashboard"
                className="text-[11px] font-bold underline text-rose-100 hover:text-white shrink-0"
              >
                Manage Window
              </Link>
            </div>
          </div>
        )}

        {/* Compact Top-Right Admin Lock Indicator + Timer */}
        <div
          style={getLiquidGlassPillStyle(isEffectiveDark, 'rose')}
          className={`fixed top-[66px] right-4 z-40 flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] transition-colors ${
            isEffectiveDark ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
          <span className={`font-bold ${isEffectiveDark ? 'text-rose-200' : 'text-rose-900'}`}>
            Maintenance Lock
          </span>
          {status.scheduledEndAt && remainingToEndMs !== null && (
            <span
              className={`font-mono font-bold px-1.5 py-0.5 rounded-full ${
                isEffectiveDark
                  ? 'bg-rose-500/20 text-rose-100 border border-rose-400/30'
                  : 'bg-rose-500/15 text-rose-950 border border-rose-400/30'
              }`}
            >
              {formatMaintenanceCountdown(remainingToEndMs)}
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleQuickEnd()}
            disabled={ending}
            className={`px-2 py-0.5 rounded-full font-bold transition cursor-pointer disabled:opacity-60 ${
              isEffectiveDark
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-rose-600 text-white hover:bg-rose-700'
            }`}
          >
            {ending ? 'Ending...' : 'End'}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {status.showBanner && (
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 text-white px-4 py-1.5 border-b border-amber-700/60 shrink-0 z-30 shadow-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-3.5 h-3.5 text-white shrink-0 animate-pulse" />
              <span className="font-bold shrink-0">Maintenance Notice:</span>
              <span className="text-amber-50 truncate">
                {status.message ||
                  'Please save or submit any pending applications before maintenance begins.'}
              </span>
            </div>
            {status.scheduledEndAt && (
              <span className="text-[11px] text-amber-100 font-medium shrink-0">
                Est. recovery {formatLocalDateTime(status.scheduledEndAt)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Compact Top-Right Floating Countdown Pill */}
      <div
        title={
          status.message ||
          'Scheduled system maintenance warning — please finish pending tasks before countdown reaches 00:00.'
        }
        style={getLiquidGlassPillStyle(isEffectiveDark, 'amber')}
        className={`fixed top-[66px] right-4 z-40 flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] transition-colors ${
          isEffectiveDark ? 'text-slate-100' : 'text-slate-900'
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
        <Clock
          className={`w-3.5 h-3.5 shrink-0 ${
            isEffectiveDark ? 'text-amber-300' : 'text-amber-700'
          }`}
        />
        <span className={`font-semibold ${isEffectiveDark ? 'text-slate-100' : 'text-slate-900'}`}>
          Maintenance in
        </span>
        <span
          className={`font-mono font-bold tracking-wide px-1.5 py-0.5 rounded-full ${
            isEffectiveDark
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
              : 'bg-amber-500/15 text-amber-950 border border-amber-500/25'
          }`}
        >
          {remainingToStartMs !== null && remainingToStartMs > 0
            ? formatMaintenanceCountdown(remainingToStartMs)
            : 'Starting...'}
        </span>
      </div>
    </>
  );
};

/**
 * Full-screen lock experience displayed automatically to connected non-admin users
 * when active maintenance starts, with server-synced recovery countdown and auto-unlock.
 */
export const MaintenanceLockScreen: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const { status, remainingToEndMs, isRealtimeConnected, refreshMaintenance } = useMaintenance();
  const [refreshing, setRefreshing] = useState(false);

  const handleManualCheck = async () => {
    setRefreshing(true);
    try {
      await refreshMaintenance();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 flex flex-col items-center justify-center p-5 text-slate-900">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200/90 shadow-2xl p-7 sm:p-9 text-center space-y-5">
        <div className="mx-auto flex justify-center">
          <EdlJobPortalLogo size="md" />
        </div>

        <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-amber-50 border border-amber-200 text-amber-600 shadow-xs">
          <Wrench className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>System Maintenance in Progress</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight pt-1">
            CEB EDL Job Portal Temporarily Unavailable
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {status.message ||
              'Essential system maintenance is currently underway. Your saved profile and application drafts remain safely stored.'}
          </p>
        </div>

        {status.scheduledEndAt && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Estimated Time Until Automatic Recovery
            </p>
            <p className="text-2xl font-mono font-bold text-sky-700 tracking-wider">
              {remainingToEndMs !== null && remainingToEndMs > 0
                ? formatMaintenanceCountdown(remainingToEndMs)
                : 'Completing shortly...'}
            </p>
            <p className="text-[11px] text-slate-500">
              Target completion: {formatLocalDateTime(status.scheduledEndAt)}
            </p>
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-sky-50/80 border border-sky-200/80 text-sky-900 text-xs flex items-center justify-center gap-2">
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${isRealtimeConnected ? 'text-emerald-600' : 'text-sky-600'}`}
          />
          <span>
            This page monitors live portal status and will unlock automatically when maintenance
            ends.
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => void handleManualCheck()}
            disabled={refreshing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Checking Status...' : 'Check Status'}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
