import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  Phone,
  CreditCard,
  CheckCircle2,
  Briefcase,
  LogIn,
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  KeyRound,
} from 'lucide-react';
import { EdlJobPortalLogo } from '../../components/common/EdlJobPortalLogo';
import { MaintenanceCountdownBanner } from '../../components/common/MaintenanceUI';
import { SeasonalGreetingPill } from '../../components/common/SeasonalOrnaments';
import { LanguageSelector } from '../../components/common/LanguageSelector';
import { ThemeBanner } from '../../components/theme/ThemeBanner';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatMaintenanceCountdown, useMaintenance } from '../../contexts/useMaintenance';
import { apiClient } from '../../utils/apiClient';
import { fetchPublicPortalSettings, getPortalSettings } from '../../utils/portalStorage';

type RegisterStep = 'EMAIL_VERIFY' | 'DETAILS';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { t } = useLanguage();
  const { status: maintenanceStatus, remainingToEndMs } = useMaintenance();

  const [step, setStep] = useState<RegisterStep>('EMAIL_VERIFY');
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verificationToken, setVerificationToken] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');

  const [fullName, setFullName] = useState('');
  const [nic, setNic] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [portalSettings, setPortalSettings] = useState(() => getPortalSettings());

  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    void fetchPublicPortalSettings().then((s) => setPortalSettings(s));
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [resendCooldown]);

  const maintenanceActive =
    maintenanceStatus.maintenanceMode || portalSettings.maintenanceMode;
  const registrationClosed =
    maintenanceActive || !portalSettings.allowApplicantRegistration;

  const extractApiError = (err: unknown, fallback: string) => {
    if (axios.isAxiosError(err)) {
      const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
      if (serverMsg) return serverMsg;
    }
    return fallback;
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setIsSendingOtp(true);
    try {
      const res = await apiClient.post<{
        email: string;
        expiresInSeconds: number;
        resendCooldownSeconds: number;
        message: string;
      }>('/api/auth/send-registration-otp', { email: cleanEmail });

      setEmail(cleanEmail);
      setOtpSent(true);
      setOtpDigits(['', '', '', '', '', '']);
      setResendCooldown(res.data.resendCooldownSeconds || 30);
      setInfoMsg(res.data.message);
      window.setTimeout(() => otpInputRefs.current[0]?.focus(), 80);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not send verification code. Please try again.'));
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleOtpDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < cleaned.length && index + i < 6; i++) {
        next[index + i] = cleaned[i];
      }
      setOtpDigits(next);
      const focusIdx = Math.min(5, index + cleaned.length);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    otpInputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const code = otpDigits.join('');
    if (code.length !== 6) {
      setErrorMsg('Please enter all 6 digits of your verification code.');
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const res = await apiClient.post<{
        verified: boolean;
        verificationToken: string;
        message: string;
      }>('/api/auth/verify-registration-otp', {
        email: email.trim().toLowerCase(),
        otp: code,
      });

      if (res.data.verified && res.data.verificationToken) {
        setVerificationToken(res.data.verificationToken);
        setStep('DETAILS');
        setErrorMsg('');
        setInfoMsg('');
      }
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Invalid or expired verification code.'));
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleChangeEmail = () => {
    setStep('EMAIL_VERIFY');
    setOtpSent(false);
    setOtpDigits(['', '', '', '', '', '']);
    setVerificationToken('');
    setErrorMsg('');
    setInfoMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (registrationClosed) {
      setErrorMsg(t('register.errClosed'));
      return;
    }

    if (!verificationToken) {
      setErrorMsg('Please verify your email address with a 6-digit OTP code first.');
      setStep('EMAIL_VERIFY');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg(t('register.errMismatch'));
      return;
    }

    if (!agreeTerms) {
      setErrorMsg(t('register.errTerms'));
      return;
    }

    setIsLoading(true);
    const result = await register({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      verificationToken,
      nic: nic.trim(),
      phone: phone.trim(),
      password,
    });
    setIsLoading(false);

    if (!result.ok) {
      setErrorMsg(result.error || t('register.errGeneric'));
      return;
    }
    navigate('/applicant/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#e5ecf4] flex flex-col justify-between selection:bg-sky-500 selection:text-white">
      {/* Top Simple Header */}
      <header className="bg-white border-b border-slate-300/80 px-4 sm:px-10 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <EdlJobPortalLogo size="md" />
          <SeasonalGreetingPill className="hidden sm:inline-flex" />
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSelector variant="dropdown" />
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 transition shadow-xs"
          >
            <LogIn className="w-4 h-4" />
            <span>{t('register.signIn')}</span>
          </Link>
        </div>
      </header>

      <MaintenanceCountdownBanner />
      <ThemeBanner />

      {/* Main Register Body */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-auto">
        <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">

          {/* Left Presentation Panel */}
          <div className="md:col-span-5 bg-gradient-to-br from-[#0c2b4d] to-[#04172a] text-white p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-medium border border-sky-400/30 mb-6">
                <Briefcase className="w-3.5 h-3.5" />
                {t('register.badge')}
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-white leading-snug">
                {t('register.panelTitleLine1')} <br />
                <span className="text-sky-400">{t('register.panelTitleLine2')}</span>
              </h2>

              <p className="mt-3 text-xs text-slate-300 leading-relaxed">
                {t('register.panelDesc')}
              </p>

              <div className="mt-6 space-y-3 border-t border-slate-700/60 pt-6">
                <div className="flex items-start gap-2.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{t('register.benefit1')}</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{t('register.benefit2')}</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{t('register.benefit3')}</span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-700/60 mt-6 text-[11px] text-slate-400">
              {t('register.internalNotice')}
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div className="mb-4">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('register.signupTitle')}</h1>
              <p className="text-xs text-slate-500 mt-1">
                {t('register.signupSubtitle')}
              </p>
            </div>

            {/* 2-Step Registration Progress */}
            {!registrationClosed && (
              <div className="mb-5 grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-slate-100 border border-slate-200/80">
                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                    step === 'EMAIL_VERIFY'
                      ? 'bg-white text-sky-700 shadow-2xs border border-sky-200'
                      : 'text-emerald-700'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      step === 'EMAIL_VERIFY'
                        ? 'bg-sky-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {step === 'DETAILS' ? '✓' : '1'}
                  </span>
                  <span className="truncate">Verify Email (OTP)</span>
                </div>

                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                    step === 'DETAILS'
                      ? 'bg-white text-sky-700 shadow-2xs border border-sky-200'
                      : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      step === 'DETAILS' ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    2
                  </span>
                  <span className="truncate">Account Details</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="mb-4 p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs">
                {infoMsg}
              </div>
            )}

            {registrationClosed ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3 text-xs text-amber-900">
                <p className="font-bold text-sm text-amber-950">
                  {maintenanceActive
                    ? t('register.closedMaintenanceTitle')
                    : t('register.closedRegTitle')}
                </p>
                <p className="leading-relaxed">
                  {maintenanceActive
                    ? maintenanceStatus.message || t('register.closedMaintenanceDesc')
                    : t('register.closedRegDesc')}
                </p>
                {maintenanceActive &&
                  maintenanceStatus.scheduledEndAt &&
                  remainingToEndMs !== null && (
                    <p className="font-mono font-bold text-amber-800">
                      Estimated recovery in {formatMaintenanceCountdown(remainingToEndMs)}
                    </p>
                  )}
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold transition"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t('register.returnLogin')}</span>
                </Link>
              </div>
            ) : step === 'EMAIL_VERIFY' ? (
              <div className="space-y-4">
                {!otpSent ? (
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                      <span>
                        Enter your email address first. We will send a <strong>6-digit OTP code</strong> to verify that your email is valid before creating your account.
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t('register.email')}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          placeholder={t('register.emailPlaceholder')}
                          className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 transition"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSendingOtp}
                      className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-70 cursor-pointer"
                    >
                      {isSendingOtp ? (
                        <>
                          <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Sending Verification Code...</span>
                        </>
                      ) : (
                        <>
                          <span>Send 6-Digit OTP Code</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                          Verification Code Sent To
                        </p>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate mt-0.5">
                          {email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleChangeEmail}
                        className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline shrink-0 cursor-pointer"
                      >
                        Change
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                        <span>Enter 6-Digit OTP Code</span>
                      </label>
                      <div className="grid grid-cols-6 gap-2 sm:gap-3">
                        {otpDigits.map((digit, idx) => (
                          <input
                            key={idx}
                            ref={(el) => {
                              otpInputRefs.current[idx] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                            maxLength={6}
                            value={digit}
                            onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                            onPaste={handleOtpPaste}
                            aria-label={`OTP digit ${idx + 1}`}
                            className="h-12 text-center text-lg font-bold tracking-wider bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white text-slate-900 transition"
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-2">
                        Check your inbox (and Spam/Junk folder). Code expires in 10 minutes.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={isVerifyingOtp || otpDigits.join('').length !== 6}
                      className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-60 cursor-pointer"
                    >
                      {isVerifyingOtp ? (
                        <>
                          <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Verifying Code...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Verify Email &amp; Continue</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-slate-500">Didn&apos;t receive the code?</span>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || isSendingOtp}
                        onClick={() => void handleSendOtp()}
                        className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:text-sky-800 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>
                          {resendCooldown > 0
                            ? `Resend in ${resendCooldown}s`
                            : 'Resend 6-Digit Code'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}

                <div className="text-center pt-2 text-xs text-slate-500 border-t border-slate-100">
                  {t('register.alreadyHaveAccount')}{' '}
                  <Link to="/login" className="font-semibold text-sky-600 hover:underline">
                    {t('register.signIn')}
                  </Link>
                </div>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Verified Email Pill */}
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                      Email Verified
                    </span>
                    <span className="text-xs font-semibold text-slate-900 truncate block">
                      {email}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleChangeEmail}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline shrink-0 cursor-pointer"
                >
                  Change
                </button>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('register.fullName')}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder={t('register.fullNamePlaceholder')}
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 transition"
                  />
                </div>
              </div>

              {/* NIC & Phone Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('register.nic')}
                  </label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={nic}
                      onChange={(e) => setNic(e.target.value)}
                      required
                      placeholder={t('register.nicPlaceholder')}
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('register.phone')}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      placeholder={t('register.phonePlaceholder')}
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Password & Confirm */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('register.password')}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full pl-9 pr-10 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('register.confirmPassword')}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Agreement checkbox */}
              <div className="pt-1">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span className="text-xs text-slate-600">
                    {t('register.agreeTerms')}
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-70 cursor-pointer"
              >
                {isLoading ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>{t('register.createBtn')}</span>
                  </>
                )}
              </button>

              <div className="text-center pt-2 text-xs text-slate-500">
                {t('register.alreadyHaveAccount')}{' '}
                <Link to="/login" className="font-semibold text-sky-600 hover:underline">
                  {t('register.signIn')}
                </Link>
              </div>
            </form>
            )}
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-3 text-center text-xs text-slate-400">
        {t('brand.copyright')}
      </footer>
    </div>
  );
};
