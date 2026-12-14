import React, { useState, useMemo, useEffect } from 'react';
import {
  User,
  GraduationCap,
  Briefcase,
  FolderLock,
  ShieldCheck,
  Save,
  Plus,
  Pencil,
  Trash2,
  UploadCloud,
  Download,
  CheckCircle2,
  AlertCircle,
  X,
  Mail,
  Phone,
  CreditCard,
  MapPin,
  Calendar,
  Award,
  Eye,
  EyeOff,
  FileText,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  type CandidateProfile,
  type EducationEntry,
  type WorkExperienceEntry,
} from '../../data/mockRecruitmentData';
import {
  PORTAL_DATA_SYNCED_EVENT,
  changePasswordOnBackend,
  getCachedCandidateProfile,
  getPortalSettings,
  saveCandidateProfileToBackend,
} from '../../utils/portalStorage';
import {
  MapLocationPickerModal,
  type SelectedMapLocation,
} from '../../components/common/MapLocationPickerModal';

type ProfileTab = 'PERSONAL' | 'EDUCATION' | 'EXPERIENCE' | 'DOCUMENTS';

const SRI_LANKA_PROVINCES = [
  'Western Province',
  'Central Province',
  'Southern Province',
  'North Western Province',
  'Sabaragamuwa Province',
  'North Central Province',
  'Uva Province',
  'Eastern Province',
  'Northern Province',
];

export const CandidateProfilePage: React.FC = () => {
  const { currentUser, updateCurrentUser } = useAuth();
  const { t } = useLanguage();

  const [profile, setProfile] = useState<CandidateProfile>(() =>
    getCachedCandidateProfile({
      name: currentUser?.name,
      email: currentUser?.email,
    })
  );

  useEffect(() => {
    const sync = () => {
      setProfile(
        getCachedCandidateProfile({
          name: currentUser?.name,
          email: currentUser?.email,
        })
      );
    };
    window.addEventListener(PORTAL_DATA_SYNCED_EVENT, sync);
    return () => window.removeEventListener(PORTAL_DATA_SYNCED_EVENT, sync);
  }, [currentUser?.name, currentUser?.email]);

  const [activeTab, setActiveTab] = useState<ProfileTab>('PERSONAL');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Education modal state
  const [eduModalOpen, setEduModalOpen] = useState(false);
  const [editingEdu, setEditingEdu] = useState<EducationEntry | null>(null);
  const [eduForm, setEduForm] = useState<Omit<EducationEntry, 'id'>>({
    title: '',
    institution: '',
    fieldOfStudy: '',
    completionYear: '',
    gradeOrClass: '',
    professionalBody: '',
  });

  // Experience modal state
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<WorkExperienceEntry | null>(null);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [expForm, setExpForm] = useState<Omit<WorkExperienceEntry, 'id'>>({
    role: '',
    organization: '',
    startDate: '',
    endDate: '',
    currentlyWorking: false,
    responsibilities: '',
  });

  // Password change state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [anchorDate] = useState(() => new Date());

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const persistProfile = (nextProfile: CandidateProfile, message?: string) => {
    setProfile(nextProfile);
    if (nextProfile.fullName && nextProfile.fullName !== currentUser?.name) {
      updateCurrentUser({ name: nextProfile.fullName });
    }
    void saveCandidateProfileToBackend(nextProfile)
      .then(() => {
        if (message) showToast(message, 'success');
      })
      .catch(() => {
        showToast(t('profile.savedSyncError'), 'error');
      });
  };

  // Dynamic Profile Completeness calculation
  const completeness = useMemo(() => {
    let score = 0;
    const checks = [
      Boolean(profile.fullName.trim() && profile.nic.trim() && profile.dob.trim()),
      Boolean(profile.phone.trim() && profile.address.trim() && profile.district.trim()),
      Boolean(profile.bio.trim().length >= 20),
      profile.education.length > 0,
      profile.experience.length > 0,
      ...profile.documents.map((doc) => Boolean(doc.fileName)),
    ];
    const completed = checks.filter(Boolean).length;
    score = Math.round((completed / checks.length) * 100);
    return Math.min(100, score);
  }, [profile]);

  const totalExperienceYears = useMemo(() => {
<<<<<<< Updated upstream
    if (profile.experience.length === 0) return t('profile.yrsZero');
=======
    if (profile.experience.length === 0) return t('profile.zeroYrs');
>>>>>>> Stashed changes
    let totalMonths = 0;
    const now = anchorDate;
    profile.experience.forEach((exp) => {
      if (!exp.startDate) return;
      const [sy, sm] = exp.startDate.split('-').map(Number);
      const start = new Date(sy, (sm || 1) - 1, 1);
      let end = now;
      if (!exp.currentlyWorking && exp.endDate) {
        const [ey, em] = exp.endDate.split('-').map(Number);
        end = new Date(ey, (em || 1) - 1, 1);
      }
      const diff = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
      if (diff > 0) totalMonths += diff;
    });
    const years = (totalMonths / 12).toFixed(1);
<<<<<<< Updated upstream
    return t('profile.yrsValue', {
      years: years.endsWith('.0') ? years.slice(0, -2) : years,
    });
  }, [profile.experience, anchorDate, t]);

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    persistProfile(profile, t('profile.personalSavedToast'));
  };

  const handleConfirmMapLocation = (loc: SelectedMapLocation) => {
    const next: CandidateProfile = {
      ...profile,
      address: loc.address || profile.address,
      district: loc.district || profile.district,
      province: loc.province || profile.province,
      latitude: loc.latitude,
      longitude: loc.longitude,
    };
    persistProfile(next, t('profile.mapLocationSavedToast'));
    setMapModalOpen(false);
=======
    return `${years.endsWith('.0') ? years.slice(0, -2) : years}${t('profile.yrsSuffix')}`;
  }, [profile.experience, t]);

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    persistProfile(profile, t('profile.personalSaved'));
>>>>>>> Stashed changes
  };

  // Education CRUD handlers
  const openAddEdu = () => {
    setEditingEdu(null);
    setEduForm({
      title: '',
      institution: '',
      fieldOfStudy: '',
      completionYear: '',
      gradeOrClass: '',
      professionalBody: '',
    });
    setEduModalOpen(true);
  };

  const openEditEdu = (entry: EducationEntry) => {
    setEditingEdu(entry);
    setEduForm({
      title: entry.title,
      institution: entry.institution,
      fieldOfStudy: entry.fieldOfStudy,
      completionYear: entry.completionYear,
      gradeOrClass: entry.gradeOrClass,
      professionalBody: entry.professionalBody || '',
    });
    setEduModalOpen(true);
  };

  const handleSaveEdu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduForm.title.trim() || !eduForm.institution.trim()) return;

    const updatedList = editingEdu
      ? profile.education.map((item) =>
          item.id === editingEdu.id ? { ...eduForm, id: editingEdu.id } : item
        )
      : [{ ...eduForm, id: `edu-${Date.now()}` }, ...profile.education];

    persistProfile(
      { ...profile, education: updatedList },
<<<<<<< Updated upstream
      editingEdu ? t('profile.qualUpdatedToast') : t('profile.qualAddedToast')
=======
      editingEdu ? t('profile.eduUpdated') : t('profile.eduAdded')
>>>>>>> Stashed changes
    );
    setEduModalOpen(false);
  };

  const handleDeleteEdu = (id: string) => {
    persistProfile(
      { ...profile, education: profile.education.filter((e) => e.id !== id) },
<<<<<<< Updated upstream
      t('profile.qualRemovedToast')
=======
      t('profile.eduRemoved')
>>>>>>> Stashed changes
    );
  };

  // Experience CRUD handlers
  const openAddExp = () => {
    setEditingExp(null);
    setExpForm({
      role: '',
      organization: '',
      startDate: '',
      endDate: '',
      currentlyWorking: false,
      responsibilities: '',
    });
    setExpModalOpen(true);
  };

  const openEditExp = (entry: WorkExperienceEntry) => {
    setEditingExp(entry);
    setExpForm({
      role: entry.role,
      organization: entry.organization,
      startDate: entry.startDate,
      endDate: entry.endDate,
      currentlyWorking: entry.currentlyWorking,
      responsibilities: entry.responsibilities,
    });
    setExpModalOpen(true);
  };

  const handleSaveExp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.role.trim() || !expForm.organization.trim()) return;

    const cleanedExp = {
      ...expForm,
      endDate: expForm.currentlyWorking ? '' : expForm.endDate,
    };

    const updatedList = editingExp
      ? profile.experience.map((item) =>
          item.id === editingExp.id ? { ...cleanedExp, id: editingExp.id } : item
        )
      : [{ ...cleanedExp, id: `exp-${Date.now()}` }, ...profile.experience];

    persistProfile(
      { ...profile, experience: updatedList },
<<<<<<< Updated upstream
      editingExp ? t('profile.expUpdatedToast') : t('profile.expAddedToast')
=======
      editingExp ? t('profile.expUpdated') : t('profile.expAdded')
>>>>>>> Stashed changes
    );
    setExpModalOpen(false);
  };

  const handleDeleteExp = (id: string) => {
    persistProfile(
      { ...profile, experience: profile.experience.filter((e) => e.id !== id) },
<<<<<<< Updated upstream
      t('profile.expRemovedToast')
=======
      t('profile.expRemoved')
>>>>>>> Stashed changes
    );
  };

  // Document Vault handlers
  const portalSettings = getPortalSettings();
  const handleDocumentUpload = (docId: string, file: File | undefined) => {
    if (!file) return;
    const maxBytes = portalSettings.maxUploadSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
<<<<<<< Updated upstream
      showToast(t('profile.fileTooLargeToast', { max: portalSettings.maxUploadSizeMb }), 'error');
=======
      showToast(t('profile.fileLimitError', { maxMb: portalSettings.maxUploadSizeMb }), 'error');
>>>>>>> Stashed changes
      return;
    }

    const sizeFormatted =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    const updatedDocs = profile.documents.map((doc) =>
      doc.id === docId
        ? {
            ...doc,
            fileName: file.name,
            uploadedDate: new Date().toISOString().split('T')[0],
            fileSize: sizeFormatted,
          }
        : doc
    );

    persistProfile(
      { ...profile, documents: updatedDocs },
      t('profile.docUploadedToast', { file: file.name })
    );
  };

  const handleRemoveDocument = (docId: string) => {
    const updatedDocs = profile.documents.map((doc) =>
      doc.id === docId
        ? { ...doc, fileName: undefined, uploadedDate: undefined, fileSize: undefined }
        : doc
    );
    persistProfile({ ...profile, documents: updatedDocs }, t('profile.docRemovedToast'));
  };

  // Password Change handler
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw || !newPw || !confirmPw) {
<<<<<<< Updated upstream
      showToast(t('profile.pwFillAllErr'), 'error');
      return;
    }
    if (newPw.length < 6) {
      showToast(t('profile.pwTooShortErr'), 'error');
      return;
    }
    if (newPw !== confirmPw) {
      showToast(t('profile.pwMismatchErr'), 'error');
      return;
    }
    try {
      await changePasswordOnBackend(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      showToast(t('profile.pwUpdatedToast'), 'success');
    } catch {
      showToast(t('profile.pwUpdateErr'), 'error');
    }
=======
      showToast(t('profile.pwEmptyError'), 'error');
      return;
    }
    if (newPw.length < 8) {
      showToast(t('profile.pwLengthError'), 'error');
      return;
    }
    if (newPw !== confirmPw) {
      showToast(t('profile.pwMismatchError'), 'error');
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    showToast(t('profile.pwUpdatedSuccess'), 'success');
>>>>>>> Stashed changes
  };

  const tabs: { id: ProfileTab; label: string; icon: React.ReactNode; badge?: string | number }[] = [
    { id: 'PERSONAL', label: t('profile.tabs.personal'), icon: <User className="w-4 h-4" /> },
    {
      id: 'EDUCATION',
      label: t('profile.tabs.education'),
      icon: <GraduationCap className="w-4 h-4" />,
      badge: profile.education.length,
    },
    {
      id: 'EXPERIENCE',
      label: t('profile.tabs.experience'),
      icon: <Briefcase className="w-4 h-4" />,
      badge: profile.experience.length,
    },
    {
      id: 'DOCUMENTS',
      label: t('profile.tabs.documents'),
      icon: <FolderLock className="w-4 h-4" />,
      badge: `${profile.documents.filter((d) => d.fileName).length}/${profile.documents.length}`,
    },
  ];

  const uploadedDocsCount = profile.documents.filter((d) => d.fileName).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('profile.title')}</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t('profile.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => persistProfile(profile, t('profile.savedSuccess'))}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer self-start sm:self-auto"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{t('profile.saveBtn')}</span>
        </button>
      </div>

      {/* Inline Toast Feedback */}
      {toast && (
        <div
          className={`rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs font-semibold border shadow-2xs ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Profile Hero Card & Live Completeness Meter */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Candidate Identity */}
          <div className="flex items-start sm:items-center gap-4">
            {currentUser?.avatar ? (
              <img
                src={currentUser.avatar}
                alt={profile.fullName}
                className="w-16 h-16 rounded-2xl object-cover ring-2 ring-sky-100 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-sky-100 text-sky-700 font-bold text-xl flex items-center justify-center shrink-0">
                {profile.fullName.charAt(0) || 'C'}
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                  {profile.fullName}
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" />
<<<<<<< Updated upstream
                  {completeness >= 80 ? t('profile.profileReady') : t('profile.needsDetails')}
=======
                  {completeness >= 80 ? t('profile.readyBadge') : t('profile.needsDetailsBadge')}
>>>>>>> Stashed changes
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {profile.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-slate-400" />
<<<<<<< Updated upstream
                  {t('profile.nicLabel')} <strong className="text-slate-700">{profile.nic}</strong>
=======
                  {t('profile.nicPrefix')} <strong className="text-slate-700">{profile.nic}</strong>
>>>>>>> Stashed changes
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {profile.district}, {profile.province}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
<<<<<<< Updated upstream
                  {t('profile.experienceLabel')}{' '}
                  <strong className="text-slate-700">{totalExperienceYears}</strong>
=======
                  {t('profile.expPrefix')} <strong className="text-slate-700">{totalExperienceYears}</strong>
>>>>>>> Stashed changes
                </span>
              </div>
            </div>
          </div>

          {/* Right: Live Profile Completeness Meter */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 lg:w-80 shrink-0">
            <div className="flex items-center justify-between text-xs mb-1.5">
<<<<<<< Updated upstream
              <span className="font-bold text-slate-700">{t('profile.profileCompleteness')}</span>
=======
              <span className="font-bold text-slate-700">{t('profile.completenessLabel')}</span>
>>>>>>> Stashed changes
              <span
                className={`font-black ${
                  completeness === 100
                    ? 'text-emerald-600'
                    : completeness >= 75
                    ? 'text-sky-600'
                    : 'text-amber-600'
                }`}
              >
                {completeness}%
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  completeness === 100
                    ? 'bg-emerald-500'
                    : completeness >= 75
                    ? 'bg-sky-600'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${completeness}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              {completeness === 100
<<<<<<< Updated upstream
                ? t('profile.allVerifiedMsg')
                : t('profile.vaultDocsProgress', {
=======
                ? t('profile.allVerifiedHint')
                : t('profile.vaultUploadedHint', {
>>>>>>> Stashed changes
                    uploaded: uploadedDocsCount,
                    total: profile.documents.length,
                  })}
            </p>
          </div>
        </div>

        {/* 4-Tab Navigation */}
        <div className="flex flex-wrap gap-2 pt-5 mt-5 border-t border-slate-100">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-xs border border-sky-600'
                    : 'bg-slate-50 text-slate-700 border border-slate-300/80 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Personal Details */}
      {activeTab === 'PERSONAL' && (
        <form
          onSubmit={handleSavePersonal}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-6"
        >
          <div>
            <h3 className="text-base font-bold text-slate-900">{t('profile.identityHeading')}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('profile.identitySub')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.fullNameLabel')}
              </label>
              <input
                type="text"
                required
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
<<<<<<< Updated upstream
                {t('profile.nicFieldLabel')}
=======
                {t('profile.nicLabel')}
>>>>>>> Stashed changes
              </label>
              <input
                type="text"
                required
                value={profile.nic}
                onChange={(e) => setProfile({ ...profile, nic: e.target.value })}
                placeholder={t('profile.nicPlaceholder')}
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.dobLabel')}
              </label>
              <input
                type="date"
                required
                value={profile.dob}
                onChange={(e) => setProfile({ ...profile, dob: e.target.value })}
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
              />
            </div>

            <div>
<<<<<<< Updated upstream
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.genderLabel')}
              </label>
=======
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('profile.genderLabel')}</label>
>>>>>>> Stashed changes
              <select
                value={profile.gender}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    gender: e.target.value as CandidateProfile['gender'],
                  })
                }
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 cursor-pointer"
              >
<<<<<<< Updated upstream
                <option value="Female">{t('profile.genderFemale')}</option>
                <option value="Male">{t('profile.genderMale')}</option>
                <option value="Prefer not to say">{t('profile.genderPreferNot')}</option>
=======
                <option value="Female">{t('profile.genders.Female')}</option>
                <option value="Male">{t('profile.genders.Male')}</option>
                <option value="Prefer not to say">{t('profile.genders.Prefer not to say')}</option>
>>>>>>> Stashed changes
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.primaryEmailLabel')}
              </label>
              <input
                type="email"
                disabled
                value={profile.email}
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.mobileLabel')}
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
                />
              </div>
            </div>

            <div className="md:col-span-2">
<<<<<<< Updated upstream
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {t('profile.addressLabel')}
                </label>
                <div className="flex items-center gap-2">
                  {typeof profile.latitude === 'number' && typeof profile.longitude === 'number' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      {t('profile.pinnedBadge', {
                        lat: profile.latitude.toFixed(4),
                        lng: profile.longitude.toFixed(4),
                      })}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setMapModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-[11px] font-semibold transition cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{t('profile.selectOnMapBtn')}</span>
                  </button>
                </div>
              </div>
=======
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.addressLabel')}
              </label>
>>>>>>> Stashed changes
              <input
                type="text"
                required
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
              />
            </div>

            <div>
<<<<<<< Updated upstream
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.districtLabel')}
              </label>
=======
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('profile.districtLabel')}</label>
>>>>>>> Stashed changes
              <input
                type="text"
                required
                value={profile.district}
                onChange={(e) => setProfile({ ...profile, district: e.target.value })}
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
              />
            </div>

            <div>
<<<<<<< Updated upstream
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.provinceLabel')}
              </label>
=======
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('profile.provinceLabel')}</label>
>>>>>>> Stashed changes
              <select
                value={profile.province}
                onChange={(e) => setProfile({ ...profile, province: e.target.value })}
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 cursor-pointer"
              >
                {SRI_LANKA_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.bioLabel')}
              </label>
              <textarea
                rows={3}
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                placeholder={t('profile.bioPlaceholder')}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{t('profile.savePersonalBtn')}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Education & Qualifications */}
      {activeTab === 'EDUCATION' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
<<<<<<< Updated upstream
                {t('profile.academicHeading')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('profile.academicSub')}
=======
                {t('profile.eduHeading')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('profile.eduSub')}
>>>>>>> Stashed changes
              </p>
            </div>
            <button
              type="button"
              onClick={openAddEdu}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('profile.addQualBtn')}</span>
            </button>
          </div>

          {profile.education.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <GraduationCap className="w-9 h-9 text-slate-300 mx-auto mb-2" />
<<<<<<< Updated upstream
              <p className="text-sm font-bold text-slate-700">{t('profile.noQualTitle')}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('profile.noQualSub')}
=======
              <p className="text-sm font-bold text-slate-700">{t('profile.noEduTitle')}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('profile.noEduSub')}
>>>>>>> Stashed changes
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.education.map((edu) => (
                <div
                  key={edu.id}
                  className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 transition flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200/70">
                        {edu.completionYear}
                      </span>
                      {edu.professionalBody && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Award className="w-3 h-3" />
                          {edu.professionalBody}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-slate-900">{edu.title}</h4>
                    <p className="text-xs font-semibold text-slate-600">{edu.institution}</p>
                    <p className="text-xs text-slate-500">
                      {edu.fieldOfStudy}
                      {edu.gradeOrClass ? ` • ${edu.gradeOrClass}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditEdu(edu)}
                      className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-sky-700 hover:border-sky-200 transition cursor-pointer"
<<<<<<< Updated upstream
                      title={t('profile.editQualTooltip')}
=======
                      title={t('profile.editQualTitle')}
>>>>>>> Stashed changes
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEdu(edu.id)}
                      className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:border-rose-200 transition cursor-pointer"
<<<<<<< Updated upstream
                      title={t('profile.removeQualTooltip')}
=======
                      title={t('profile.removeQualTitle')}
>>>>>>> Stashed changes
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Work Experience */}
      {activeTab === 'EXPERIENCE' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{t('profile.expHeading')}</h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
<<<<<<< Updated upstream
                  {t('profile.expTotalBadge', { total: totalExperienceYears })}
=======
                  {t('profile.expTotalBadge', { years: totalExperienceYears })}
>>>>>>> Stashed changes
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('profile.expSub')}
              </p>
            </div>
            <button
              type="button"
              onClick={openAddExp}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('profile.addExpBtn')}</span>
            </button>
          </div>

          {profile.experience.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Briefcase className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">{t('profile.noExpTitle')}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('profile.noExpSub')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.experience.map((exp) => (
                <div
                  key={exp.id}
                  className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 transition flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-md">
                        <Calendar className="w-3 h-3 text-slate-400" />
<<<<<<< Updated upstream
                        {exp.startDate} —{' '}
                        {exp.currentlyWorking
                          ? t('profile.presentLabel')
                          : exp.endDate || t('profile.naLabel')}
=======
                        {exp.startDate} — {exp.currentlyWorking ? t('profile.presentLabel') : exp.endDate || t('profile.naLabel')}
>>>>>>> Stashed changes
                      </span>
                      {exp.currentlyWorking && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {t('profile.currentRoleBadge')}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-slate-900">{exp.role}</h4>
                    <p className="text-xs font-semibold text-sky-700">{exp.organization}</p>
                    {exp.responsibilities && (
                      <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
                        {exp.responsibilities}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditExp(exp)}
                      className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-sky-700 hover:border-sky-200 transition cursor-pointer"
<<<<<<< Updated upstream
                      title={t('profile.editExpTooltip')}
=======
                      title={t('profile.editExpTitle')}
>>>>>>> Stashed changes
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteExp(exp.id)}
                      className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:border-rose-200 transition cursor-pointer"
<<<<<<< Updated upstream
                      title={t('profile.removeExpTooltip')}
=======
                      title={t('profile.removeExpTitle')}
>>>>>>> Stashed changes
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Document Vault & Account Security */}
      {activeTab === 'DOCUMENTS' && (
        <div className="space-y-6">
          {/* Document Vault */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">{t('profile.vaultHeading')}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('profile.vaultSub')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile.documents.map((doc) => {
                const isUploaded = Boolean(doc.fileName);
                return (
                  <div
                    key={doc.id}
                    className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-4 ${
                      isUploaded
                        ? 'bg-slate-50/70 border-slate-200'
                        : 'bg-amber-50/40 border-amber-200 border-dashed'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                          {doc.label}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                            isUploaded
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : doc.required
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {isUploaded
                            ? t('profile.uploadedStatus')
                            : doc.required
<<<<<<< Updated upstream
                            ? t('profile.requiredStatus')
                            : t('profile.optionalStatus')}
=======
                              ? t('common.required')
                              : t('profile.optionalStatus')}
>>>>>>> Stashed changes
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500">{doc.description}</p>

                      {isUploaded && (
                        <div className="mt-2 p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 truncate">{doc.fileName}</p>
                            <p className="text-[10px] text-slate-400">
<<<<<<< Updated upstream
                              {t('profile.uploadedOnMeta', {
=======
                              {t('profile.uploadedOnDate', {
>>>>>>> Stashed changes
                                size: doc.fileSize,
                                date: doc.uploadedDate,
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
<<<<<<< Updated upstream
                              onClick={() =>
                                showToast(t('profile.downloadingToast', { file: doc.fileName }))
                              }
                              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition cursor-pointer"
                              title={t('profile.downloadFileTooltip')}
=======
                              onClick={() => showToast(t('profile.downloadingToast', { file: doc.fileName }))}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition cursor-pointer"
                              title={t('profile.downloadFileTitle')}
>>>>>>> Stashed changes
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveDocument(doc.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
<<<<<<< Updated upstream
                              title={t('profile.removeFileTooltip')}
=======
                              title={t('profile.removeFileTitle')}
>>>>>>> Stashed changes
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer transition">
                      <UploadCloud className="w-3.5 h-3.5 text-sky-600" />
<<<<<<< Updated upstream
                      <span>
                        {isUploaded ? t('profile.replaceDocBtn') : t('profile.uploadPdfScanBtn')}
                      </span>
=======
                      <span>{isUploaded ? t('profile.replaceDocBtn') : t('profile.uploadScanBtn')}</span>
>>>>>>> Stashed changes
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={(e) => {
                          handleDocumentUpload(doc.id, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Account Security: Change Password */}
          <form
            onSubmit={handlePasswordChange}
            className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-sky-600" />
                  <span>{t('profile.securityHeading')}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('profile.securitySub')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
<<<<<<< Updated upstream
                <span>{showPw ? t('profile.hidePw') : t('profile.showPw')}</span>
=======
                <span>{showPw ? t('profile.hideBtn') : t('profile.showBtn')}</span>
>>>>>>> Stashed changes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('profile.currentPwLabel')}
                </label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('profile.newPwLabel')}
                </label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder={t('profile.newPwPlaceholder')}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('profile.confirmPwLabel')}
                </label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder={t('profile.confirmPwPlaceholder')}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
              >
                {t('profile.updatePwBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Add / Edit Qualification */}
      {eduModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdu}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
<<<<<<< Updated upstream
                {editingEdu ? t('profile.editQualModalTitle') : t('profile.addQualModalTitle')}
=======
                {editingEdu ? t('profile.editQualModal') : t('profile.addQualModal')}
>>>>>>> Stashed changes
              </h3>
              <button
                type="button"
                onClick={() => setEduModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('profile.degreeTitleLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={eduForm.title}
                  onChange={(e) => setEduForm({ ...eduForm, title: e.target.value })}
                  placeholder={t('profile.degreeTitlePlaceholder')}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('profile.institutionLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={eduForm.institution}
                  onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                  placeholder={t('profile.institutionPlaceholder')}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('profile.fieldOfStudyLabel')}
                </label>
                <input
                  type="text"
                  value={eduForm.fieldOfStudy}
                  onChange={(e) => setEduForm({ ...eduForm, fieldOfStudy: e.target.value })}
                  placeholder={t('profile.fieldOfStudyPlaceholder')}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('profile.completionYearLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={eduForm.completionYear}
                    onChange={(e) => setEduForm({ ...eduForm, completionYear: e.target.value })}
                    placeholder={t('profile.completionYearPlaceholder')}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('profile.classGradeLabel')}
                  </label>
                  <input
                    type="text"
                    value={eduForm.gradeOrClass}
                    onChange={(e) => setEduForm({ ...eduForm, gradeOrClass: e.target.value })}
                    placeholder={t('profile.classGradePlaceholder')}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
<<<<<<< Updated upstream
                  {t('profile.profBodyLabel')}
=======
                  {t('profile.membershipLabel')}
>>>>>>> Stashed changes
                </label>
                <input
                  type="text"
                  value={eduForm.professionalBody}
                  onChange={(e) => setEduForm({ ...eduForm, professionalBody: e.target.value })}
<<<<<<< Updated upstream
                  placeholder={t('profile.profBodyPlaceholder')}
=======
                  placeholder={t('profile.membershipPlaceholder')}
>>>>>>> Stashed changes
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEduModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                {editingEdu ? t('profile.updateBtn') : t('profile.addQualBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Add / Edit Work Experience */}
      {expModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveExp}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
<<<<<<< Updated upstream
                {editingExp ? t('profile.editExpModalTitle') : t('profile.addExpModalTitle')}
=======
                {editingExp ? t('profile.editExpModal') : t('profile.addExpModal')}
>>>>>>> Stashed changes
              </h3>
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('profile.jobTitleLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={expForm.role}
                  onChange={(e) => setExpForm({ ...expForm, role: e.target.value })}
                  placeholder={t('profile.jobTitlePlaceholder')}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('profile.orgLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={expForm.organization}
                  onChange={(e) => setExpForm({ ...expForm, organization: e.target.value })}
                  placeholder={t('profile.orgPlaceholder')}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('profile.startMonthLabel')}
                  </label>
                  <input
                    type="month"
                    required
                    value={expForm.startDate}
                    onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('profile.endMonthLabel')}
                  </label>
                  <input
                    type="month"
                    disabled={expForm.currentlyWorking}
                    value={expForm.currentlyWorking ? '' : expForm.endDate}
                    onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={expForm.currentlyWorking}
                  onChange={(e) =>
                    setExpForm({ ...expForm, currentlyWorking: e.target.checked })
                  }
                  className="rounded text-sky-600"
                />
                <span>{t('profile.currentlyWorkingLabel')}</span>
              </label>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('profile.responsibilitiesLabel')}
                </label>
                <textarea
                  rows={3}
                  value={expForm.responsibilities}
                  onChange={(e) =>
                    setExpForm({ ...expForm, responsibilities: e.target.value })
                  }
                  placeholder={t('profile.responsibilitiesPlaceholder')}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                {editingExp ? t('profile.updateBtn') : t('profile.addExpBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Map Location Picker Modal */}
      {mapModalOpen && (
        <MapLocationPickerModal
          isOpen={mapModalOpen}
          initialLat={profile.latitude}
          initialLng={profile.longitude}
          initialAddress={profile.address}
          initialDistrict={profile.district}
          initialProvince={profile.province}
          onClose={() => setMapModalOpen(false)}
          onConfirm={handleConfirmMapLocation}
        />
      )}
    </div>
  );
};
