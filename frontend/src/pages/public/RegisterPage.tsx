import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { EdlJobPortalLogo } from '../../components/common/EdlJobPortalLogo';
import { LanguageSelector } from '../../components/common/LanguageSelector';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { fetchPublicPortalSettings, getPortalSettings } from '../../utils/portalStorage';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { t } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [nic, setNic] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [portalSettings, setPortalSettings] = useState(() => getPortalSettings());

  useEffect(() => {
    void fetchPublicPortalSettings().then((s) => setPortalSettings(s));
  }, []);

  const registrationClosed =
    portalSettings.maintenanceMode || !portalSettings.allowApplicantRegistration;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (registrationClosed) {
      setErrorMsg(t('register.errClosed'));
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
      nic: nic.trim(),
      phone: phone.trim(),
      password,
    });
    setIsLoading(false);

<<<<<<< Updated upstream
    if (!result.ok) {
      setErrorMsg(result.error || t('register.errGeneric'));
      return;
    }
    navigate('/applicant/dashboard');
=======
    setTimeout(() => {
      const cleanEmail = email.trim().toLowerCase();
      const existingUsers = getSystemUsers();
      const duplicate = existingUsers.find((u) => u.email.toLowerCase() === cleanEmail);
      if (duplicate) {
        setIsLoading(false);
        setErrorMsg(t('register.errDuplicate'));
        return;
      }

      saveSystemUsers([
        {
          id: `usr-app-${Date.now().toString().slice(-4)}`,
          name: fullName.trim(),
          email: cleanEmail,
          role: 'APPLICANT',
          department: 'External Candidate',
          status: 'Active',
          lastActive: 'Just now',
          createdAt: '2026-11-26',
        },
        ...existingUsers,
      ]);

      appendAuditLog({
        actorName: fullName.trim(),
        actorRole: 'APPLICANT',
        action: 'Registered New Applicant Account',
        target: cleanEmail,
        category: 'AUTH',
        severity: 'INFO',
        details: `Self-registered candidate profile (NIC: ${nic.trim()}).`,
      });

      const result = login(cleanEmail, 'APPLICANT', fullName.trim());
      setIsLoading(false);

      if (!result.ok) {
        setErrorMsg(result.error || t('register.errGeneric'));
        return;
      }
      navigate('/applicant/dashboard');
    }, 600);
>>>>>>> Stashed changes
  };

  return (
    <div className="min-h-screen bg-[#e5ecf4] flex flex-col justify-between selection:bg-sky-500 selection:text-white">
      {/* Top Simple Header */}
      <header className="bg-white border-b border-slate-300/80 px-4 sm:px-10 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <EdlJobPortalLogo size="md" />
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
            <div className="mb-5">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('register.signupTitle')}</h1>
              <p className="text-xs text-slate-500 mt-1">
                {t('register.signupSubtitle')}
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMsg}
              </div>
            )}

            {registrationClosed ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3 text-xs text-amber-900">
                <p className="font-bold text-sm text-amber-950">
                  {portalSettings.maintenanceMode
                    ? t('register.closedMaintenanceTitle')
                    : t('register.closedRegTitle')}
                </p>
                <p className="leading-relaxed">
                  {portalSettings.maintenanceMode
                    ? t('register.closedMaintenanceDesc')
                    : t('register.closedRegDesc')}
                </p>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold transition"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t('register.returnLogin')}</span>
                </Link>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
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

              {/* Email */}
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
