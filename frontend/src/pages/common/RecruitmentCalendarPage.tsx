import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Briefcase,
  FileText,
  MapPin,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateApplicationStatus } from '../../i18n/helpers';
import {
  getHrVacancies,
  getApplicantApplications,
  getHrApplications,
} from '../../utils/portalStorage';

type EventCategory = 'ALL' | 'EXAM' | 'DEADLINE' | 'APPLIED';

interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  subtitle: string;
  location?: string;
  time?: string;
  category: Exclude<EventCategory, 'ALL'>;
  targetPath: string;
}

<<<<<<< Updated upstream
const WEEKDAY_KEYS = [
  'calendar.weekdays.sun',
  'calendar.weekdays.mon',
  'calendar.weekdays.tue',
  'calendar.weekdays.wed',
  'calendar.weekdays.thu',
  'calendar.weekdays.fri',
  'calendar.weekdays.sat',
];

const CATEGORY_STYLES: Record<
  Exclude<EventCategory, 'ALL'>,
  { pill: string; dot: string; labelKey: string; iconBg: string }
=======
const CATEGORY_STYLES: Record<
  Exclude<EventCategory, 'ALL'>,
  { pill: string; dot: string; iconBg: string }
>>>>>>> Stashed changes
> = {
  EXAM: {
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
<<<<<<< Updated upstream
    labelKey: 'calendar.catLabels.EXAM',
=======
>>>>>>> Stashed changes
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  DEADLINE: {
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
<<<<<<< Updated upstream
    labelKey: 'calendar.catLabels.DEADLINE',
=======
>>>>>>> Stashed changes
    iconBg: 'bg-amber-50 text-amber-600',
  },
  APPLIED: {
    pill: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
<<<<<<< Updated upstream
    labelKey: 'calendar.catLabels.APPLIED',
=======
>>>>>>> Stashed changes
    iconBg: 'bg-sky-50 text-sky-600',
  },
};

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const RecruitmentCalendarPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { t, currentMeta } = useLanguage();
  const navigate = useNavigate();

  const weekdays = [
    t('calendar.weekdays.sun'),
    t('calendar.weekdays.mon'),
    t('calendar.weekdays.tue'),
    t('calendar.weekdays.wed'),
    t('calendar.weekdays.thu'),
    t('calendar.weekdays.fri'),
    t('calendar.weekdays.sat'),
  ];

  const [today] = useState(() => new Date());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(
    toDateKey(today.getFullYear(), today.getMonth(), today.getDate())
  );
  const [activeFilter, setActiveFilter] = useState<EventCategory>('ALL');

  const events = useMemo<CalendarEvent[]>(() => {
    const list: CalendarEvent[] = [];
    const role = currentUser?.role;

    // 1. Vacancy Closing Dates
    getHrVacancies()
      .filter((v) => v.status === 'PUBLISHED')
      .forEach((vac) => {
        list.push({
          id: `vac-${vac.id}`,
          date: vac.closingDate,
          title: t('calendar.closingPrefix', { title: vac.title }),
          subtitle: `${vac.jobCode} • ${vac.department}`,
          location: vac.location,
          category: 'DEADLINE',
          targetPath: role === 'HR' ? '/hr/vacancies' : '/applicant/vacancies',
        });
      });

    // 2. Role-specific Exams, Interviews & Submission Dates
    if (role === 'APPLICANT') {
      getApplicantApplications(currentUser?.email).forEach((app) => {
        list.push({
          id: `sub-${app.id}`,
          date: app.appliedDate,
          title: t('calendar.appliedPrefix', { title: app.jobTitle }),
          subtitle: `${app.referenceNo} • ${translateApplicationStatus(t, app.status)}`,
          location: app.location,
          category: 'APPLIED',
          targetPath: '/applicant/applications',
        });
        if (app.callLetter) {
          list.push({
            id: `cl-${app.id}`,
            date: app.callLetter.date,
            title: `${app.callLetter.type}`,
            subtitle: `${app.jobTitle} (${app.referenceNo})`,
            location: app.callLetter.venue,
            time: app.callLetter.time,
            category: 'EXAM',
            targetPath: '/applicant/applications',
          });
        }
      });
    } else {
      getHrApplications().forEach((app) => {
        if (app.callLetter) {
          list.push({
            id: `hr-cl-${app.id}`,
            date: app.callLetter.date,
            title: `${app.callLetter.type}: ${app.candidateName}`,
            subtitle: `${app.jobTitle} (${app.referenceNo})`,
            location: app.callLetter.venue,
            time: app.callLetter.time,
            category: 'EXAM',
            targetPath:
              role === 'DIRECTOR'
                ? '/director/shortlisted'
                : role === 'HR'
                ? '/hr/shortlist'
                : '/admin/dashboard',
          });
        }
      });
    }

    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [currentUser?.email, currentUser?.role, t]);

  const filteredEvents = useMemo(
    () =>
      activeFilter === 'ALL'
        ? events
        : events.filter((ev) => ev.category === activeFilter),
    [events, activeFilter]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    filteredEvents.forEach((ev) => {
      const existing = map.get(ev.date) || [];
      existing.push(ev);
      map.set(ev.date, existing);
    });
    return map;
  }, [filteredEvents]);

  // Calendar grid calculation
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString(currentMeta.locale, {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToDate = (dateStr: string) => {
    const [y, m] = dateStr.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
      setSelectedDate(dateStr);
    }
  };

  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());
  const selectedDayEvents = eventsByDate.get(selectedDate) || [];

  const totalByCategory = useMemo(
    () => ({
      ALL: events.length,
      EXAM: events.filter((e) => e.category === 'EXAM').length,
      DEADLINE: events.filter((e) => e.category === 'DEADLINE').length,
      APPLIED: events.filter((e) => e.category === 'APPLIED').length,
    }),
    [events]
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {t('calendar.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t('calendar.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleJumpToDate(todayKey)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs transition cursor-pointer self-start sm:self-auto"
        >
          <CalendarIcon className="w-3.5 h-3.5 text-sky-600" />
          <span>{t('calendar.jumpToToday')}</span>
        </button>
      </div>

      {/* Category Filter Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: t('calendar.allEvents') },
              { id: 'EXAM', label: t('calendar.examsInterviews') },
              { id: 'DEADLINE', label: t('calendar.vacancyClosingDates') },
              ...(currentUser?.role === 'APPLICANT'
                ? ([{ id: 'APPLIED', label: t('calendar.mySubmissions') }] as const)
                : []),
            ] as const
          ).map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {tab.id !== 'ALL' && (
                  <span className={`w-2 h-2 rounded-full ${CATEGORY_STYLES[tab.id].dot}`} />
                )}
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {totalByCategory[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-slate-400">
          {t('calendar.clickHint')}
        </span>
      </div>

      {/* Main Calendar + Day Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Month Calendar Grid */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          {/* Month Controls */}
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition cursor-pointer"
                title={t('calendar.prevMonth')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition cursor-pointer"
                title={t('calendar.nextMonth')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
<<<<<<< Updated upstream
            {WEEKDAY_KEYS.map((dayKey) => (
=======
            {weekdays.map((day) => (
>>>>>>> Stashed changes
              <div
                key={dayKey}
                className="py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400"
              >
                {t(dayKey)}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[82px] rounded-xl bg-slate-50/40" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateKey = toDateKey(viewYear, viewMonth, dayNum);
              const dayEvents = eventsByDate.get(dateKey) || [];
              const isSelected = selectedDate === dateKey;
              const isToday = todayKey === dateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDate(dateKey)}
                  className={`min-h-[82px] p-2 rounded-xl border text-left flex flex-col justify-between transition cursor-pointer ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/50 ring-2 ring-sky-200'
                      : dayEvents.length > 0
                      ? 'border-slate-200 bg-white hover:border-sky-300'
                      : 'border-slate-100 bg-slate-50/40 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday
                          ? 'bg-sky-600 text-white'
                          : isSelected
                          ? 'text-sky-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] font-bold text-slate-400">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 w-full mt-1">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className={`px-1.5 py-0.5 rounded border text-[9px] font-bold truncate ${
                          CATEGORY_STYLES[ev.category].pill
                        }`}
                      >
<<<<<<< Updated upstream
                        {t(CATEGORY_STYLES[ev.category].labelKey)}
=======
                        {t(`calendar.catLabels.${ev.category}`)}
>>>>>>> Stashed changes
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <span className="block text-[9px] font-semibold text-slate-500 px-1">
                        {t('calendar.moreCount', { count: dayEvents.length - 2 })}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Day Details + All Upcoming Events */}
        <div className="lg:col-span-4 space-y-5">
          {/* Selected Date Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
                {t('calendar.selectedDate')}
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">{selectedDate}</h3>
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                {t('calendar.noEventsOnDate', { date: selectedDate })}
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayEvents.map((ev) => {
                  const style = CATEGORY_STYLES[ev.category];
                  return (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${style.pill}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
<<<<<<< Updated upstream
                          {t(style.labelKey)}
=======
                          {t(`calendar.catLabels.${ev.category}`)}
>>>>>>> Stashed changes
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(ev.targetPath)}
                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-sky-600 hover:underline cursor-pointer"
                        >
                          <span>{t('calendar.openBtn')}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>

                      <h4 className="font-bold text-slate-900 leading-snug">{ev.title}</h4>
                      <p className="text-[11px] text-slate-600">{ev.subtitle}</p>

                      {(ev.time || ev.location) && (
                        <div className="pt-1 border-t border-slate-200/70 space-y-1 text-[11px] text-slate-500">
                          {ev.time && (
                            <p className="flex items-center gap-1.5">
                              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{ev.time}</span>
                            </p>
                          )}
                          {ev.location && (
                            <p className="flex items-center gap-1.5">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{ev.location}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* All Scheduled Timeline List */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">{t('calendar.allUpcomingTitle')}</h3>
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {filteredEvents.map((ev) => {
                const style = CATEGORY_STYLES[ev.category];
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleJumpToDate(ev.date)}
                    className={`w-full text-left p-2.5 rounded-xl border transition flex items-start gap-2.5 cursor-pointer ${
                      selectedDate === ev.date
                        ? 'bg-sky-50/70 border-sky-200'
                        : 'bg-slate-50/60 border-slate-200/70 hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${style.iconBg}`}
                    >
                      {ev.category === 'EXAM' ? (
                        <Clock className="w-3.5 h-3.5" />
                      ) : ev.category === 'DEADLINE' ? (
                        <Briefcase className="w-3.5 h-3.5" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {ev.title}
                        </span>
                        <span className="text-[10px] font-mono font-semibold text-slate-500 shrink-0">
                          {ev.date}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">{ev.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
