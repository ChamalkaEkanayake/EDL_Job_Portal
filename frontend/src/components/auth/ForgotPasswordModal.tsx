import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiClient } from '../../utils/apiClient';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  onClose: () => void;
  onSuccess: (email: string, message: string) => void;
}

type ResetStep = 'EMAIL' | 'OTP' | 'NEW_PASSWORD';

function extractErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: string; error?: string } } })?.response
    ?.data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  return fallback;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  initialEmail = '',
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<ResetStep>('EMAIL');
  const [email, setEmail] = useState(() =>
    initialEmail.includes('@') ? initialEmail.trim() : ''
  );
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  if (!isOpen) return null;

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await apiClient.post<{
        email: string;
        expiresInSeconds: number;
        resendCooldownSeconds: number;
        message: string;
      }>('/api/auth/forgot-password/send-otp', { email: cleanEmail });
      setEmail(res.data.email || cleanEmail);
      setCooldownSeconds(res.data.resendCooldownSeconds || 30);
      setInfoMsg(res.data.message);
      setOtp('');
      setStep('OTP');
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(
          err,
          'Could not send password reset verification code. Please check the email and try again.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      setErrorMsg('Please enter the 6-digit security code sent to your email.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const res = await apiClient.post<{
        verified: boolean;
        resetToken: string;
        message: string;
      }>('/api/auth/forgot-password/verify-otp', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      setResetToken(res.data.resetToken);
      setInfoMsg(res.data.message);
      setStep('NEW_PASSWORD');
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(err, 'Invalid or expired security code. Please check and try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please verify both fields.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await apiClient.post<{ message: string }>('/api/auth/forgot-password/reset', {
        email: cleanEmail,
        resetToken,
        newPassword,
      });
      onSuccess(
        cleanEmail,
        res.data.message ||
          'Password reset successful! Sign in with your new password.'
      );
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(err, 'Could not update your password. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0c2b4d] to-[#0369a1] text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4 text-sky-200" />
            </div>
            <div>
              <h2 id="forgot-password-modal-title" className="text-sm font-bold">
                Reset Account Password
              </h2>
              <p className="text-[11px] text-sky-100/90 mt-0.5">
                Verify your registered email with a 6-digit security code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close password reset modal"
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between text-[11px] font-semibold">
          {(
            [
              { key: 'EMAIL', label: '1. Account Email' },
              { key: 'OTP', label: '2. 6-Digit Code' },
              { key: 'NEW_PASSWORD', label: '3. New Password' },
            ] as const
          ).map((item, idx) => {
            const stepOrder = ['EMAIL', 'OTP', 'NEW_PASSWORD'].indexOf(step);
            const active = idx === stepOrder;
            const completed = idx < stepOrder;
            return (
              <span
                key={item.key}
                className={`inline-flex items-center gap-1 ${
                  active
                    ? 'text-sky-700 font-bold'
                    : completed
                    ? 'text-emerald-700'
                    : 'text-slate-400'
                }`}
              >
                {completed && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                <span>{item.label}</span>
              </span>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && !errorMsg && (
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {step === 'EMAIL' && (
            <form onSubmit={(e) => void handleSendOtp(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. yourname@gmail.com"
                    className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  We will send a one-time 6-digit security code to this email address.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const cleanEmail = email.trim().toLowerCase();
                    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                      setErrorMsg('Enter your registered email address above first.');
                      return;
                    }
                    setEmail(cleanEmail);
                    setErrorMsg('');
                    setInfoMsg(`Enter the 6-digit security code already sent to ${cleanEmail}.`);
                    setStep('OTP');
                  }}
                  className="text-[11px] font-semibold text-sky-600 hover:text-sky-700 hover:underline cursor-pointer"
                >
                  Already have a 6-digit code?
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isSubmitting ? 'Sending Code...' : 'Send 6-Digit Code'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {step === 'OTP' && (
            <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Enter 6-Digit Verification Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('EMAIL');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>Change Email</span>
                  </button>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full py-3 px-4 text-center text-2xl font-extrabold tracking-[0.45em] font-mono bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-900"
                />

                <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500">
                  <span>Sent to {email}</span>
                  <button
                    type="button"
                    disabled={cooldownSeconds > 0 || isSubmitting}
                    onClick={() => void handleSendOtp()}
                    className="font-semibold text-sky-600 hover:text-sky-700 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {cooldownSeconds > 0
                      ? `Resend in ${cooldownSeconds}s`
                      : 'Resend Code'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || otp.length !== 6}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Verifying...' : 'Verify Code'}</span>
                </button>
              </div>
            </form>
          )}

          {step === 'NEW_PASSWORD' && (
            <form onSubmit={(e) => void handleResetPassword(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNewPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoFocus
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-9 pr-10 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full pl-9 pr-10 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Updating...' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
