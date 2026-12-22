import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Power,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import axios from 'axios';
import { formatMaintenanceCountdown, useMaintenance } from '../../contexts/useMaintenance';

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function formatIsoReadable(iso: string | null): string {
  if (!iso) return 'Not set';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Invalid date';
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function extractErrorMsg(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
    if (serverMsg) return serverMsg;
  }
  return fallback;
}

/**
 * Enterprise System Maintenance Management Center embedded inside Admin Console.
 * Supports scheduled maintenance windows with real-time portal countdowns, emergency
 * immediate lockout with confirmation, and one-click auto-recovery restoration.
 */
export const MaintenanceControlPanel: React.FC = () => {
  const {
    status,
    remainingToStartMs,
    remainingToEndMs,
    isRealtimeConnected,
    scheduleMaintenance,
    activateEmergencyMaintenance,
    endOrCancelMaintenance,
    setMaintenanceBannerEnabled,
  } = useMaintenance();
  const [togglingBanner, setTogglingBanner] = useState(false);

  const [startLocal, setStartLocal] = useState<string>(() =>
    toLocalInputValue(new Date(Date.now() + 15 * 60 * 1000))
  );
  const [endLocal, setEndLocal] = useState<string>(() =>
    toLocalInputValue(new Date(Date.now() + 45 * 60 * 1000))
  );
  const [noticeMessage, setNoticeMessage] = useState<string>('');
  const [notifyUsers, setNotifyUsers] = useState<boolean>(true);
  const [confirmEmergency, setConfirmEmergency] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const applyStartOffsetMinutes = (minutes: number) => {
    const nextStart = new Date(Date.now() + minutes * 60 * 1000);
    setStartLocal(toLocalInputValue(nextStart));
    if (endLocal) {
      const prevStartMs = Date.parse(startLocal);
      const prevEndMs = Date.parse(endLocal);
      const durationMs =
        Number.isFinite(prevStartMs) && Number.isFinite(prevEndMs) && prevEndMs > prevStartMs
          ? prevEndMs - prevStartMs
          : 30 * 60 * 1000;
      setEndLocal(toLocalInputValue(new Date(nextStart.getTime() + durationMs)));
    }
  };

  const applyDurationMinutes = (minutes: number | null) => {
    if (minutes === null) {
      setEndLocal('');
      return;
    }
    const baseDate =
      status.state === 'MAINTENANCE'
        ? new Date()
        : Number.isFinite(Date.parse(startLocal))
          ? new Date(Date.parse(startLocal))
          : new Date();
    setEndLocal(toLocalInputValue(new Date(baseDate.getTime() + minutes * 60 * 1000)));
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!startLocal) {
      setFeedback({ type: 'error', text: 'Please select a scheduled start date and time.' });
      return;
    }

    const startDate = new Date(startLocal);
    if (Number.isNaN(startDate.getTime())) {
      setFeedback({ type: 'error', text: 'Invalid start date/time.' });
      return;
    }

    let endIso: string | null = null;
    if (endLocal) {
      const endDate = new Date(endLocal);
      if (Number.isNaN(endDate.getTime()) || endDate.getTime() <= startDate.getTime()) {
        setFeedback({
          type: 'error',
          text: 'Estimated completion time must be after the scheduled start time.',
        });
        return;
      }
      endIso = endDate.toISOString();
    }

    setIsSubmitting(true);
    try {
      await scheduleMaintenance({
        scheduledStartAt: startDate.toISOString(),
        scheduledEndAt: endIso,
        message: noticeMessage.trim(),
        notifyUsers,
        showBanner: status.showBanner,
      });
      setConfirmEmergency(false);
      setFeedback({
        type: 'success',
        text: 'Maintenance window scheduled and live warning countdown pushed to all connected portals.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMsg(err, 'Failed to schedule maintenance window.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleActivateEmergency = async () => {
    setFeedback(null);
    let endIso: string | null = null;
    if (endLocal) {
      const endDate = new Date(endLocal);
      if (!Number.isNaN(endDate.getTime()) && endDate.getTime() > Date.now()) {
        endIso = endDate.toISOString();
      }
    }

    setIsSubmitting(true);
    try {
      await activateEmergencyMaintenance({
        scheduledEndAt: endIso,
        message: noticeMessage.trim(),
        notifyUsers,
        showBanner: status.showBanner,
      });
      setConfirmEmergency(false);
      setFeedback({
        type: 'success',
        text: 'Emergency Maintenance Mode activated. Non-admin portals are now locked.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMsg(err, 'Failed to activate emergency maintenance.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEndOrCancel = async () => {
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const wasActive = status.state === 'MAINTENANCE';
      await endOrCancelMaintenance();
      setConfirmEmergency(false);
      setFeedback({
        type: 'success',
        text: wasActive
          ? 'Maintenance ended. All portals unlocked automatically in real time.'
          : 'Scheduled maintenance window cancelled.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMsg(err, 'Failed to restore portal state.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const stateBadge =
    status.state === 'MAINTENANCE'
      ? {
          label: 'MAINTENANCE ACTIVE',
          classes: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500 animate-pulse',
        }
      : status.state === 'SCHEDULED'
        ? {
            label: 'SCHEDULED WARNING',
            classes: 'bg-amber-50 text-amber-800 border-amber-200',
            dot: 'bg-amber-500 animate-pulse',
          }
        : {
            label: 'PORTAL ONLINE',
            classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            dot: 'bg-emerald-500',
          };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              status.state === 'MAINTENANCE'
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : status.state === 'SCHEDULED'
                  ? 'bg-amber-50 border-amber-200 text-amber-600'
                  : 'bg-sky-50 border-sky-200 text-sky-600'
            }`}
          >
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              System Maintenance & Scheduled Downtime Control
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Schedule advance portal warnings with a live countdown across Applicant, HR, and
              Director portals, or trigger an emergency system lock with automatic recovery.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full border ${stateBadge.classes}`}
          >
            <span className={`w-2 h-2 rounded-full ${stateBadge.dot}`} />
            {stateBadge.label}
          </span>
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
              isRealtimeConnected
                ? 'bg-slate-50 border-slate-200 text-slate-600'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}
          >
            {isRealtimeConnected ? 'SSE Live' : 'Reconnecting'}
          </span>
        </div>
      </div>

      {/* Live Active / Scheduled Summary Strip */}
      {status.state !== 'ONLINE' && (
        <div
          className={`p-4 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
            status.state === 'MAINTENANCE'
              ? 'bg-rose-50/70 border-rose-200 text-rose-950'
              : 'bg-amber-50/80 border-amber-200 text-amber-950'
          }`}
        >
          <div className="space-y-1 text-xs">
            <div className="font-bold flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 shrink-0" />
              {status.state === 'SCHEDULED' ? (
                <span>
                  Lock begins in{' '}
                  <span className="font-mono">
                    {formatMaintenanceCountdown(remainingToStartMs)}
                  </span>{' '}
                  ({formatIsoReadable(status.scheduledStartAt)})
                </span>
              ) : (
                <span>
                  {status.scheduledEndAt
                    ? `Active lock — Auto-recovery in ${formatMaintenanceCountdown(remainingToEndMs)} (${formatIsoReadable(status.scheduledEndAt)})`
                    : 'Active lock — Manual administrator restore required'}
                </span>
              )}
            </div>
            <p className="text-xs opacity-90">{status.message}</p>
            <p className="text-[11px] opacity-75">
              Updated by {status.updatedBy}
              {status.updatedAt ? ` on ${formatIsoReadable(status.updatedAt)}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleEndOrCancel()}
            disabled={isSubmitting}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow-xs transition cursor-pointer shrink-0 disabled:opacity-60 ${
              status.state === 'MAINTENANCE'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-white hover:bg-amber-100 text-amber-900 border border-amber-300'
            }`}
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : status.state === 'MAINTENANCE' ? (
              <ShieldCheck className="w-4 h-4" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
            <span>
              {status.state === 'MAINTENANCE'
                ? 'End Maintenance & Unlock All Portals'
                : 'Cancel Scheduled Window'}
            </span>
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-bold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Scheduler + Emergency Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Schedule Maintenance Window */}
        <form
          onSubmit={handleSchedule}
          className="lg:col-span-8 p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-sky-600" />
              <span>Schedule Upcoming Maintenance Window</span>
            </h3>
            <span className="text-[11px] text-slate-500">Server auto-switches at start & end</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Start Date & Time
              </label>
              <input
                type="datetime-local"
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[
                  { label: '+5m', mins: 5 },
                  { label: '+15m', mins: 15 },
                  { label: '+1h', mins: 60 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyStartOffsetMinutes(preset.mins)}
                    className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-sky-300 hover:text-sky-700 text-[10px] font-semibold text-slate-600 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Estimated Recovery Time <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                type="datetime-local"
                value={endLocal}
                onChange={(e) => setEndLocal(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[
                  { label: '+15m dur', mins: 15 },
                  { label: '+30m dur', mins: 30 },
                  { label: '+1h dur', mins: 60 },
                  { label: 'No auto-end', mins: null },
                ].map((dur) => (
                  <button
                    key={dur.label}
                    type="button"
                    onClick={() => applyDurationMinutes(dur.mins)}
                    className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-sky-300 hover:text-sky-700 text-[10px] font-semibold text-slate-600 cursor-pointer"
                  >
                    {dur.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Maintenance Notice Message{' '}
              <span className="text-slate-400 font-normal">(shown in banner & lock screen)</span>
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={noticeMessage}
              onChange={(e) => setNoticeMessage(e.target.value)}
              placeholder="e.g., Database & Backblaze storage upgrade in progress. Please submit pending applications before downtime begins."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
            />
          </div>

          <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                Show Full Top Warning Banner (Optional)
              </p>
              <p className="text-[11px] text-slate-500">
                {status.showBanner
                  ? 'Full notice banner + compact top-right countdown timer are shown.'
                  : 'Off by default — only the compact top-right countdown timer is shown.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={status.showBanner}
              disabled={togglingBanner || isSubmitting}
              onClick={async () => {
                setTogglingBanner(true);
                setFeedback(null);
                try {
                  await setMaintenanceBannerEnabled(!status.showBanner);
                } catch (err) {
                  setFeedback({
                    type: 'error',
                    text: extractErrorMsg(err, 'Failed to update banner switch.'),
                  });
                } finally {
                  setTogglingBanner(false);
                }
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer disabled:opacity-60 ${
                status.showBanner ? 'bg-amber-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition ${
                  status.showBanner ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyUsers}
                onChange={(e) => setNotifyUsers(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <span>Broadcast portal & push notification alert to all roles</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CalendarClock className="w-3.5 h-3.5" />
              )}
              <span>
                {status.state === 'SCHEDULED'
                  ? 'Update Scheduled Window'
                  : 'Schedule Maintenance Warning'}
              </span>
            </button>
          </div>
        </form>

        {/* Right: Immediate Emergency Maintenance Switch */}
        <div className="lg:col-span-4 p-4 sm:p-5 rounded-2xl bg-rose-50/50 border border-rose-200/80 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Emergency Immediate Lock</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Immediately activates <strong>Maintenance Mode</strong> across all connected
              Applicant, HR, and Director sessions and returns HTTP <code>503</code> for non-admin
              API traffic. Only <strong>ADMIN</strong> accounts stay active.
            </p>
            <p className="text-[11px] text-slate-500">
              Uses the custom notice message & optional recovery time on the left if set in the
              future.
            </p>
          </div>

          {status.state === 'MAINTENANCE' ? (
            <button
              type="button"
              onClick={() => void handleEndOrCancel()}
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
            >
              <Power className="w-4 h-4" />
              <span>Restore Portal Online</span>
            </button>
          ) : !confirmEmergency ? (
            <button
              type="button"
              onClick={() => setConfirmEmergency(true)}
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
            >
              <Power className="w-4 h-4" />
              <span>Activate Emergency Maintenance</span>
            </button>
          ) : (
            <div className="p-3 rounded-xl bg-white border border-rose-300 space-y-2.5">
              <p className="text-[11px] font-bold text-rose-800">
                Lock out all non-admin users immediately?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleActivateEmergency()}
                  disabled={isSubmitting}
                  className="flex-1 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? 'Locking...' : 'Confirm Lock'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmergency(false)}
                  disabled={isSubmitting}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
