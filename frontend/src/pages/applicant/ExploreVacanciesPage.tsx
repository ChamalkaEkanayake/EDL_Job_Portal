import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Building2,
  Calendar,
  Briefcase,
  Users,
  CheckCircle2,
  ChevronRight,
  X,
  UploadCloud,
  FileText,
  Sparkles,
  ArrowLeft,
  Bookmark,
  Clock,
} from 'lucide-react';

import {
  getHrVacancies,
  getApplicantApplications,
  submitApplicantApplicationToBackend,
  uploadApplicationFileToBackend,
  getSavedVacancyIds,
  toggleSavedVacancy,
  getDaysUntilClosing,
  getCachedCandidateProfile,
  getPortalSettings,
  SAVED_VACANCIES_UPDATED_EVENT,
  PORTAL_DATA_SYNCED_EVENT,
  type UploadedDocumentPayloadRef,
} from '../../utils/portalStorage';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateEmploymentType } from '../../i18n/helpers';
import type { JobVacancy } from '../../types';

export const ExploreVacanciesPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const vacancies = useMemo(() => getHrVacancies(), []);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [selectedType, setSelectedType] = useState<string>('All');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Saved / Bookmarked & applied vacancy IDs
  const [savedVacancyIds, setSavedVacancyIds] = useState<string[]>(() =>
    getSavedVacancyIds(currentUser?.email)
  );
  const [appliedVacancyIds, setAppliedVacancyIds] = useState<string[]>(() =>
    getApplicantApplications(currentUser?.email).map((app) => app.vacancyId)
  );

  useEffect(() => {
    const syncSaved = () => {
      setSavedVacancyIds(getSavedVacancyIds());
      setAppliedVacancyIds(getApplicantApplications(currentUser?.email).map((app) => app.vacancyId));
    };
    window.addEventListener(SAVED_VACANCIES_UPDATED_EVENT, syncSaved);
    window.addEventListener(PORTAL_DATA_SYNCED_EVENT, syncSaved);
    window.addEventListener('storage', syncSaved);
    return () => {
      window.removeEventListener(SAVED_VACANCIES_UPDATED_EVENT, syncSaved);
      window.removeEventListener(PORTAL_DATA_SYNCED_EVENT, syncSaved);
      window.removeEventListener('storage', syncSaved);
    };
  }, [currentUser?.email]);

  // Modal state: viewing details vs applying vs submitted confirmation
  const [manualVacancy, setManualVacancy] = useState<JobVacancy | null>(null);
  const urlVacancyId = searchParams.get('vacancyId');
  const activeVacancy = useMemo(
    () =>
      manualVacancy ??
      (urlVacancyId ? vacancies.find((v) => v.id === urlVacancyId) || null : null),
    [manualVacancy, urlVacancyId, vacancies]
  );
  const [modalStep, setModalStep] = useState<'DETAILS' | 'APPLY' | 'SUCCESS'>('DETAILS');
  const [submittedRef, setSubmittedRef] = useState('');

  // Simple Application form state (pulls real uploaded CV filename from candidate profile if available)
  const profileCv = getCachedCandidateProfile({
    name: currentUser?.name,
    email: currentUser?.email,
  }).documents.find((d) => d.slotKey === 'CV' || d.id === 'doc-cv')?.fileName;
  const [qualificationSummary, setQualificationSummary] = useState('');
  const [experienceYears, setExperienceYears] = useState('2');
  const [uploadedCvName, setUploadedCvName] = useState(() => profileCv || 'Candidate_CV.pdf');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [extraDocName, setExtraDocName] = useState('');
  const [extraDocFile, setExtraDocFile] = useState<File | null>(null);
  const [isSubmittingApplication, setIsSubmittingApplication] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(true);

  const departments = useMemo(() => {
    const depts = Array.from(new Set(vacancies.map((v) => v.department)));
    return ['All', ...depts];
  }, [vacancies]);

  const publishedVacancies = useMemo(
    () => vacancies.filter((vac) => vac.status === 'PUBLISHED'),
    [vacancies]
  );

  const savedPublishedCount = useMemo(
    () => publishedVacancies.filter((vac) => savedVacancyIds.includes(vac.id)).length,
    [publishedVacancies, savedVacancyIds]
  );

  const closingSoonSavedCount = useMemo(
    () =>
      publishedVacancies.filter((vac) => {
        if (!savedVacancyIds.includes(vac.id) || appliedVacancyIds.includes(vac.id)) return false;
        const days = getDaysUntilClosing(vac.closingDate);
        return days !== null && days >= 0 && days <= 5;
      }).length,
    [publishedVacancies, savedVacancyIds, appliedVacancyIds]
  );

  const filteredVacancies = useMemo(() => {
    const matching = publishedVacancies.filter((vac) => {
      const matchesSearch =
        vac.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vac.jobCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vac.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vac.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDept = selectedDepartment === 'All' || vac.department === selectedDepartment;
      const matchesType = selectedType === 'All' || vac.employmentType === selectedType;
      const matchesSaved = !showSavedOnly || savedVacancyIds.includes(vac.id);
      return matchesSearch && matchesDept && matchesType && matchesSaved;
    });

    if (!showSavedOnly) return matching;

    return [...matching].sort((a, b) => {
      const da = getDaysUntilClosing(a.closingDate);
      const db = getDaysUntilClosing(b.closingDate);
      const rankA = da !== null && da >= 0 ? da : Number.MAX_SAFE_INTEGER;
      const rankB = db !== null && db >= 0 ? db : Number.MAX_SAFE_INTEGER;
      return rankA - rankB;
    });
  }, [publishedVacancies, searchQuery, selectedDepartment, selectedType, showSavedOnly, savedVacancyIds]);

  const handleToggleSave = (vacancyId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const { savedIds } = toggleSavedVacancy(vacancyId, currentUser?.email);
    setSavedVacancyIds(savedIds);
  };

  const formatCountdownLabel = (daysLeft: number): string => {
    if (daysLeft === 0) return t('vacancies.closesToday');
    if (daysLeft === 1) return t('vacancies.oneDayLeft');
    return `${daysLeft} ${t('vacancies.daysLeftSuffix')}`;
  };

  const openVacancyModal = (vacancy: JobVacancy, startInApply = false) => {
    setManualVacancy(vacancy);
    setModalStep(startInApply ? 'APPLY' : 'DETAILS');
    setQualificationSummary('');
    setExtraDocName('');
    setCvFile(null);
    setExtraDocFile(null);
    setApplyError(null);
  };

  const closeModal = () => {
    setManualVacancy(null);
    setModalStep('DETAILS');
    setCvFile(null);
    setExtraDocFile(null);
    setApplyError(null);
    if (urlVacancyId) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleApplicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVacancy || !agreed || isSubmittingApplication) return;

    const maxBytes = getPortalSettings().maxUploadSizeMb * 1024 * 1024;
    if (cvFile && cvFile.size > maxBytes) {
      setApplyError(`CV file exceeds ${getPortalSettings().maxUploadSizeMb} MB limit.`);
      return;
    }
    if (extraDocFile && extraDocFile.size > maxBytes) {
      setApplyError(`Supporting document exceeds ${getPortalSettings().maxUploadSizeMb} MB limit.`);
      return;
    }

    setIsSubmittingApplication(true);
    setApplyError(null);
    try {
      const uploadedDocuments: UploadedDocumentPayloadRef[] = [];

      if (cvFile) {
        const res = await uploadApplicationFileToBackend(cvFile);
        uploadedDocuments.push({
          name: res.fileName,
          docType: 'CV',
          size: res.fileSize,
          storedPath: res.storedPath,
        });
      } else if (uploadedCvName && uploadedCvName.trim()) {
        uploadedDocuments.push({
          name: uploadedCvName.trim(),
          docType: 'CV',
          size: '',
          storedPath: '',
        });
      }

      if (extraDocFile) {
        const res = await uploadApplicationFileToBackend(extraDocFile);
        uploadedDocuments.push({
          name: res.fileName,
          docType: 'Supporting',
          size: res.fileSize,
          storedPath: res.storedPath,
        });
      } else if (extraDocName && extraDocName.trim()) {
        uploadedDocuments.push({
          name: extraDocName.trim(),
          docType: 'Supporting',
          size: '',
          storedPath: '',
        });
      }

      const docs = uploadedDocuments.map((d) => d.name).filter(Boolean);
      const { referenceNo } = await submitApplicantApplicationToBackend({
        vacancy: activeVacancy,
        candidateName: currentUser?.name || 'Applicant',
        candidateEmail: currentUser?.email || 'applicant@edl.lk',
        qualificationSummary,
        experienceYears: Number(experienceYears) || 0,
        documentsSubmitted: docs,
        uploadedDocuments,
      });

      setSubmittedRef(referenceNo);
      setAppliedVacancyIds((prev) =>
        prev.includes(activeVacancy.id) ? prev : [...prev, activeVacancy.id]
      );
      setModalStep('SUCCESS');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to submit application or upload documents. Please try again.';
      setApplyError(message);
    } finally {
      setIsSubmittingApplication(false);
    }
  };

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('vacancies.title')}</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t('vacancies.subtitle')}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs self-start sm:self-auto">
          <Briefcase className="w-3.5 h-3.5 text-sky-600" />
          <span>{filteredVacancies.length} {filteredVacancies.length === 1 ? t('vacancies.vacancySingular') : t('vacancies.vacancyPlural')}</span>
        </div>
      </div>

      {/* Search & Filter Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-2xs space-y-3">
        {/* All Open vs Saved Jobs Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/80 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setShowSavedOnly(false)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                !showSavedOnly
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 text-sky-600" />
              <span>{t('vacancies.allOpenTab')}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                {publishedVacancies.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowSavedOnly(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                showSavedOnly
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${
                  savedPublishedCount > 0 ? 'text-amber-500 fill-amber-400' : 'text-slate-400'
                }`}
              />
              <span>{t('vacancies.savedJobsTab')}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                  savedPublishedCount > 0
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {savedPublishedCount}
              </span>
            </button>
          </div>

          {closingSoonSavedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowSavedOnly(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold hover:bg-amber-100/70 transition cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>
                {closingSoonSavedCount} {t('vacancies.closingSoonAlert')}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('vacancies.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 transition"
            />
          </div>

          {/* Employment Type Dropdown */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-700 font-medium cursor-pointer"
          >
            <option value="All">{t('vacancies.allTypes')}</option>
            <option value="Permanent">{translateEmploymentType(t, 'Permanent')}</option>
            <option value="Contract">{translateEmploymentType(t, 'Contract')}</option>
            <option value="Full-time">{translateEmploymentType(t, 'Full-time')}</option>
          </select>
        </div>

        {/* Department Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {departments.map((dept) => {
            const isActive = selectedDepartment === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDepartment(dept)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${isActive
                  ? 'bg-sky-600 text-white shadow-xs border border-sky-600'
                  : 'bg-slate-50 text-slate-700 border border-slate-300/80 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-800'
                  }`}
              >
                {dept === 'All' ? t('vacancies.allDivisions') : dept}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vacancies Grid */}
      {filteredVacancies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          {showSavedOnly && savedPublishedCount === 0 ? (
            <>
              <Bookmark className="w-10 h-10 text-amber-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">{t('vacancies.noSavedTitle')}</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                {t('vacancies.noSavedSub')}
              </p>
              <button
                type="button"
                onClick={() => setShowSavedOnly(false)}
                className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition cursor-pointer"
              >
                {t('vacancies.browseAllBtn')}
              </button>
            </>
          ) : (
            <>
              <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">{t('vacancies.noMatches')}</h3>
              <p className="text-xs text-slate-500 mt-1">
                {t('vacancies.noMatchesSub')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDepartment('All');
                  setSelectedType('All');
                  setShowSavedOnly(false);
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition cursor-pointer"
              >
                {t('common.reset')}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVacancies.map((vac) => {
            const isApplied = appliedVacancyIds.includes(vac.id);
            const isSaved = savedVacancyIds.includes(vac.id);
            const daysLeft = getDaysUntilClosing(vac.closingDate);
            const isClosingSoon = !isApplied && daysLeft !== null && daysLeft >= 0 && daysLeft <= 5;
            const isUrgent = isClosingSoon && daysLeft <= 1;

            const cardHighlightClass =
              isSaved && isUrgent
                ? 'tile-rose border-rose-300 ring-1 ring-rose-200/80 bg-rose-50/15'
                : isSaved && isClosingSoon
                  ? 'tile-amber border-amber-300 ring-1 ring-amber-200/80 bg-amber-50/20'
                  : isSaved
                    ? 'border-sky-300/90'
                    : 'border-slate-200';

            return (
              <div
                key={vac.id}
                className={`interactive-tile bg-white rounded-2xl border p-5 flex flex-col justify-between group ${cardHighlightClass}`}
              >
                <div>
                  {/* Top Badges & Bookmark */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/80">
                        {vac.jobCode}
                      </span>
                      {isClosingSoon && daysLeft !== null && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            isUrgent
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {formatCountdownLabel(daysLeft)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isApplied && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          {t('vacancies.appliedBadge')}
                        </span>
                      )}
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-100">
                        {translateEmploymentType(t, vac.employmentType)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleToggleSave(vac.id, e)}
                        title={isSaved ? t('vacancies.savedJob') : t('vacancies.saveJob')}
                        aria-label={isSaved ? t('vacancies.savedJob') : t('vacancies.saveJob')}
                        aria-pressed={isSaved}
                        className={`p-1.5 rounded-lg border transition cursor-pointer ${
                          isSaved
                            ? 'bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100'
                            : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-amber-600 hover:bg-amber-50 hover:border-amber-200'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Job Title */}
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-sky-700 transition leading-snug">
                    {vac.title}
                  </h3>

                  {/* Division & Location */}
                  <div className="mt-2.5 space-y-1 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{vac.department}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{vac.location}</span>
                    </p>
                  </div>

                  {/* Short Description */}
                  <p className="mt-3 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {vac.description}
                  </p>
                </div>

                {/* Footer Metadata & Actions */}
                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-500 space-y-0.5">
                    <p className="flex items-center gap-1 font-medium text-slate-700">
                      <Users className="w-3 h-3 text-slate-400" />
                      {vac.vacanciesCount} {vac.vacanciesCount === 1 ? t('vacancies.vacancySingular') : t('vacancies.vacancyPlural')}
                    </p>
                    <p
                      className={`flex items-center gap-1 ${
                        isUrgent
                          ? 'text-rose-600 font-semibold'
                          : isClosingSoon
                            ? 'text-amber-700 font-semibold'
                            : 'text-slate-400'
                      }`}
                    >
                      <Calendar className="w-3 h-3" />
                      {t('vacancies.closes')}: {vac.closingDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openVacancyModal(vac, false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
                    >
                      {t('common.viewDetails')}
                    </button>
                    {!isApplied && (
                      <button
                        onClick={() => openVacancyModal(vac, true)}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1 shadow-2xs transition cursor-pointer"
                      >
                        {t('common.applyNow')}
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Vacancy Details & Quick Apply Modal */}
      {activeVacancy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={closeModal} />

          <div className="relative z-10 bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-white">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {activeVacancy.jobCode}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                    {translateEmploymentType(t, activeVacancy.employmentType)}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {activeVacancy.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeVacancy.department} • {activeVacancy.location}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleSave(activeVacancy.id)}
                  title={
                    savedVacancyIds.includes(activeVacancy.id)
                      ? t('vacancies.savedJob')
                      : t('vacancies.saveJob')
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                    savedVacancyIds.includes(activeVacancy.id)
                      ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-amber-700 hover:bg-amber-50 hover:border-amber-200'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      savedVacancyIds.includes(activeVacancy.id) ? 'fill-amber-400 text-amber-600' : ''
                    }`}
                  />
                  <span className="hidden sm:inline">
                    {savedVacancyIds.includes(activeVacancy.id)
                      ? t('vacancies.savedShort')
                      : t('vacancies.saveShort')}
                  </span>
                </button>
                <button
                  onClick={closeModal}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {modalStep === 'DETAILS' && (
                <div className="space-y-5 text-xs sm:text-sm text-slate-600">
                  {/* Quick Meta Strip */}
                  <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                    <div>
                      <span className="text-slate-400 block">{t('vacancies.openPostsLabel')}</span>
                      <strong className="text-slate-800">
                        {t('vacancies.positionsCount', { count: activeVacancy.vacanciesCount })}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{t('vacancies.closingDateLabel')}</span>
                      <strong className="text-rose-600">{activeVacancy.closingDate}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{t('vacancies.publishedLabel')}</span>
                      <strong className="text-slate-800">{activeVacancy.createdAt}</strong>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                      {t('vacancies.roleOverviewTitle')}
                    </h4>
                    <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                      {activeVacancy.description}
                    </p>
                  </div>

                  {/* Qualifications */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                      {t('vacancies.requiredQualificationsTitle')}
                    </h4>
                    <ul className="space-y-1.5">
                      {activeVacancy.qualifications.map((qual, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{qual}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Additional Requirements */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                      {t('vacancies.keyRequirementsTitle')}
                    </h4>
                    <ul className="space-y-1.5">
                      {activeVacancy.requirements.map((req, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                          <Sparkles className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {modalStep === 'APPLY' && (
                <form id="vacancy-apply-form" onSubmit={handleApplicationSubmit} className="space-y-4">
                  {/* Candidate Auto-filled Info */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">{t('vacancies.applicantNameLabel')}</span>
                      <strong className="text-slate-800">{currentUser?.name || 'Chamalka Ekanayaka'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{t('vacancies.registeredEmailLabel')}</span>
                      <strong className="text-slate-800">{currentUser?.email || 'applicant@edl.lk'}</strong>
                    </div>
                  </div>

                  {/* Highest Qualification & Experience */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t('vacancies.highestQualLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        value={qualificationSummary}
                        onChange={(e) => setQualificationSummary(e.target.value)}
                        placeholder={t('vacancies.highestQualPlaceholder')}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t('vacancies.yearsExpLabel')}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="40"
                        required
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* CV Attachment */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t('vacancies.cvLabel')}
                    </label>
                    <label className="flex items-center justify-between p-3 rounded-xl border border-dashed border-sky-300 bg-sky-50/40 hover:bg-sky-50 cursor-pointer transition">
                      <div className="flex items-center gap-2.5 text-xs">
                        <FileText className="w-4 h-4 text-sky-600" />
                        <span className="font-semibold text-slate-700">{uploadedCvName}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-sky-600 flex items-center gap-1">
                        <UploadCloud className="w-3.5 h-3.5" />
                        {t('vacancies.changeFileBtn')}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setCvFile(file);
                            setUploadedCvName(file.name);
                          }
                        }}
                      />
                    </label>
                  </div>

                  {/* Supporting Certificates */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t('vacancies.supportingCertsLabel')}
                    </label>
                    <label className="flex items-center justify-between p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100/70 cursor-pointer transition">
                      <span className="text-xs text-slate-500">
                        {extraDocName || t('vacancies.supportingCertsPlaceholder')}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                        <UploadCloud className="w-3.5 h-3.5" />
                        {t('vacancies.browseBtn')}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setExtraDocFile(file);
                            setExtraDocName(file.name);
                          }
                        }}
                      />
                    </label>
                  </div>

                  {applyError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                      {applyError}
                    </div>
                  )}

                  {/* Declaration */}
                  <label className="flex items-start gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      required
                      className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <span className="text-[11px] text-slate-500 leading-relaxed">
                      {t('vacancies.declaration')}
                    </span>
                  </label>
                </form>
              )}

              {modalStep === 'SUCCESS' && (
                <div className="py-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{t('vacancies.submittedTitle')}</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    {t('vacancies.submittedMsgPrefix')} <strong>{activeVacancy.title}</strong>{' '}
                    {t('vacancies.submittedMsgSuffix')}
                  </p>
                  <div className="inline-block px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="text-slate-400">{t('vacancies.referenceNoLabel')} </span>
                    <strong className="text-sky-700 font-mono">{submittedRef}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              {modalStep === 'DETAILS' && (
                <>
                  <button
                    onClick={closeModal}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                  >
                    {t('common.close')}
                  </button>
                  {appliedVacancyIds.includes(activeVacancy.id) ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4" />
                      {t('vacancies.alreadyAppliedBadge')}
                    </span>
                  ) : (
                    <button
                      onClick={() => setModalStep('APPLY')}
                      className="px-5 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {t('vacancies.proceedToApply')}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}

              {modalStep === 'APPLY' && (
                <>
                  <button
                    type="button"
                    onClick={() => setModalStep('DETAILS')}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    {t('vacancies.backToDetails')}
                  </button>
                  <button
                    type="submit"
                    form="vacancy-apply-form"
                    disabled={isSubmittingApplication}
                    className="px-5 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    {isSubmittingApplication ? 'Uploading & Submitting...' : t('common.submit')}
                  </button>
                </>
              )}

              {modalStep === 'SUCCESS' && (
                <div className="w-full flex justify-center">
                  <button
                    onClick={closeModal}
                    className="px-6 py-2 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
                  >
                    {t('vacancies.doneBtn')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
