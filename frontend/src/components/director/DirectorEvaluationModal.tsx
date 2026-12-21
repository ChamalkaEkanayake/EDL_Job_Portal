import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  User,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  GraduationCap,
  Briefcase,
  FileText,
  Eye,
  Download,
  ExternalLink,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { HrApplication, HrDocumentItem } from '../../types';
import {
  fetchApplicationDocumentBlob,
  openApplicationDocumentFromBackend,
  type BoardDecisionType,
} from '../../utils/portalStorage';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateApplicationStatus } from '../../i18n/helpers';

interface DirectorEvaluationModalProps {
  application: HrApplication | null;
  onClose: () => void;
  onDecision?: (
    applicationId: string,
    decision: BoardDecisionType,
    boardRemarks: string
  ) => void;
  onToast?: (message: string) => void;
}

export const DirectorEvaluationModal: React.FC<DirectorEvaluationModalProps> = ({
  application,
  onClose,
  onDecision,
  onToast,
}) => {
  if (!application) return null;

  return (
    <DirectorEvaluationModalContent
      key={application.id}
      application={application}
      onClose={onClose}
      onDecision={onDecision}
      onToast={onToast}
    />
  );
};

const DirectorEvaluationModalContent: React.FC<{
  application: HrApplication;
  onClose: () => void;
  onDecision?: (
    applicationId: string,
    decision: BoardDecisionType,
    boardRemarks: string
  ) => void;
  onToast?: (message: string) => void;
}> = ({ application, onClose, onDecision, onToast }) => {
  const { t } = useLanguage();
  const [boardRemarks, setBoardRemarks] = useState(application.boardRemarks || '');
  const [pendingAction, setPendingAction] = useState<BoardDecisionType | null>(null);
  const [validationError, setValidationError] = useState('');
  const [previewDoc, setPreviewDoc] = useState<HrDocumentItem | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [previewContentType, setPreviewContentType] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewLoadError, setPreviewLoadError] = useState<string | null>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const activeInspectIdRef = useRef<string | null>(null);

  const revokeActivePreviewUrl = () => {
    if (previewUrlRef.current) {
      window.URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      activeInspectIdRef.current = null;
      if (previewUrlRef.current) {
        window.URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const handleClosePreview = () => {
    activeInspectIdRef.current = null;
    revokeActivePreviewUrl();
    setPreviewDoc(null);
    setPreviewBlobUrl(null);
    setPreviewContentType('');
    setPreviewLoadError(null);
    setIsLoadingPreview(false);
  };

  const handleToggleInspect = async (doc: HrDocumentItem) => {
    if (previewDoc?.id === doc.id) {
      handleClosePreview();
      return;
    }

    activeInspectIdRef.current = doc.id;
    revokeActivePreviewUrl();
    setPreviewDoc(doc);
    setPreviewBlobUrl(null);
    setPreviewContentType('');
    setPreviewLoadError(null);
    setIsLoadingPreview(true);
    onToast?.(t('director.modal.inspectDocToast', { name: doc.name }));

    try {
      const { blob, contentType } = await fetchApplicationDocumentBlob(application.id, {
        docId: doc.id,
        fileName: doc.name,
      });
      const objectUrl = window.URL.createObjectURL(blob);
      if (activeInspectIdRef.current !== doc.id) {
        window.URL.revokeObjectURL(objectUrl);
        return;
      }
      previewUrlRef.current = objectUrl;
      setPreviewBlobUrl(objectUrl);
      setPreviewContentType(contentType);
    } catch {
      if (activeInspectIdRef.current !== doc.id) return;
      setPreviewLoadError(
        'No cloud file is stored yet for this document (legacy/placeholder entry).'
      );
    } finally {
      if (activeInspectIdRef.current === doc.id) {
        setIsLoadingPreview(false);
      }
    }
  };

  const handleDownloadDocument = async (doc: HrDocumentItem, download = true) => {
    setDownloadingDocId(doc.id);
    try {
      await openApplicationDocumentFromBackend(application.id, {
        docId: doc.id,
        fileName: doc.name,
        download,
      });
    } catch {
      onToast?.(`No cloud file stored yet for "${doc.name}".`);
    } finally {
      setDownloadingDocId(null);
    }
  };

  const remarkPresets = [
    t('director.modal.presets.merit'),
    t('director.modal.presets.medical'),
    t('director.modal.presets.return'),
    t('director.modal.presets.decline'),
  ];

  const decisionLabelMap: Record<BoardDecisionType, string> = {
    Approved: t('director.modal.decisions.approved'),
    Rejected: t('director.modal.decisions.rejected'),
    'Returned to HR': t('director.modal.decisions.returned'),
  };

  const canDecide = application.status === 'Forwarded to Director Board' && Boolean(onDecision);
  const verifiedDocsCount = application.documents.filter((d) => d.status === 'Verified').length;
  const callTypeLabel = application.callLetter
    ? /interview/i.test(application.callLetter.type)
      ? t('director.modal.callTypeDirect')
      : t('director.modal.callTypeExam')
    : t('director.modal.callTypePending');

  const handleRequestDecision = (decision: BoardDecisionType) => {
    setValidationError('');
    if ((decision === 'Rejected' || decision === 'Returned to HR') && !boardRemarks.trim()) {
      setValidationError(
        decision === 'Rejected'
          ? t('director.modal.errRejected')
          : t('director.modal.errReturn')
      );
      return;
    }
    setPendingAction(decision);
  };

  const handleConfirmDecision = () => {
    if (!pendingAction || !onDecision) return;
    const finalRemarks =
      boardRemarks.trim() ||
      (pendingAction === 'Approved'
        ? t('director.modal.defaultApproved')
        : pendingAction === 'Returned to HR'
        ? t('director.modal.defaultReturn')
        : t('director.modal.defaultRejected'));
    onDecision(application.id, pendingAction, finalRemarks);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold text-sky-700 bg-sky-50 border border-sky-200/70 px-2.5 py-0.5 rounded-md">
                {application.referenceNo}
              </span>
              <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                {application.jobCode}
              </span>
              {application.meritRank && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <Award className="w-3 h-3" />
                  {t('director.modal.meritRank', { rank: application.meritRank })}
                </span>
              )}
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  application.status === 'Approved'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : application.status === 'Rejected'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : application.status === 'Forwarded to Director Board'
                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                    : 'bg-sky-50 text-sky-700 border-sky-200'
                }`}
              >
                {translateApplicationStatus(t, application.status)}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-2">
              {application.candidateName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('director.modal.appliedFor')} <strong className="text-slate-700">{application.jobTitle}</strong> •{' '}
              {application.department}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Candidate Profile + Score Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-2.5 text-xs">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t('director.modal.candidateDossier')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <p className="flex items-center gap-1.5 text-slate-700">
                <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {t('director.modal.nicLabel')} <strong>{application.candidateNic}</strong>
                </span>
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {t('director.modal.ageGender', { age: application.age, gender: application.gender })}
                </span>
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{application.candidateEmail}</span>
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{application.candidatePhone}</span>
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{t('director.modal.districtLabel', { district: application.district })}</span>
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  <strong>{t('director.modal.experienceYears', { years: application.experienceYears })}</strong>
                </span>
              </p>
            </div>

            <div className="pt-2 border-t border-slate-200/80 flex items-start gap-2">
              <GraduationCap className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <p className="text-slate-700 leading-relaxed">{application.educationSummary}</p>
            </div>
          </div>

          <div className="md:col-span-5 bg-slate-50 rounded-2xl border border-slate-200/80 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {t('director.modal.dossierSummaryTitle')}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                <span className="text-[10px] text-slate-400 block">
                  {t('director.modal.experienceShortLabel')}
                </span>
                <span className="text-base font-black text-slate-900">
                  {application.experienceYears}y
                </span>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                <span className="text-[10px] text-slate-400 block">
                  {t('director.modal.verifiedDocsCountLabel')}
                </span>
                <span className="text-base font-black text-emerald-700">
                  {verifiedDocsCount}/{application.documents.length}
                </span>
              </div>
              <div className="bg-[#07203b] rounded-xl p-2.5 text-white flex flex-col justify-center">
                <span className="text-[10px] text-sky-200 block">
                  {t('director.modal.callStageLabel')}
                </span>
                <span className="text-xs font-bold mt-0.5 truncate">{callTypeLabel}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              {t('director.modal.appliedDate')} <strong className="text-slate-700">{application.appliedDate}</strong>
            </p>
          </div>
        </div>

        {/* HR Recommendation Memo */}
        <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/70 text-xs space-y-1">
          <p className="font-bold text-sky-900 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
            {t('director.modal.hrRecommendation')}
          </p>
          <p className="text-sky-950 leading-relaxed">
            {application.hrRemarks || application.statusRemark || t('director.modal.noHrRemarks')}
          </p>
        </div>

        {/* Verified Supporting Documents + Inline Document Preview */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {t('director.modal.verifiedDocsTitle', { count: application.documents.length })}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {application.documents.map((doc) => {
              const isSelected = previewDoc?.id === doc.id;
              return (
                <div
                  key={doc.id}
                  className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs transition ${
                    isSelected
                      ? 'bg-sky-50 border-sky-300'
                      : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{doc.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {doc.type} • {doc.size} •{' '}
                        <span className="text-emerald-600 font-semibold">{doc.status}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleInspect(doc)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        isSelected
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50 border border-slate-200 bg-white'
                      }`}
                      title={t('director.modal.inspectDocTitle')}
                    >
                      <Eye className="w-3 h-3" />
                      <span>{isSelected ? t('director.modal.hide') : t('director.modal.inspect')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={downloadingDocId === doc.id}
                      onClick={() => void handleDownloadDocument(doc, true)}
                      title={`Download ${doc.name}`}
                      aria-label={`Download ${doc.name}`}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition cursor-pointer disabled:opacity-50"
                    >
                      {downloadingDocId === doc.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {previewDoc && (
            <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 border border-slate-700 text-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-bold text-white truncate">{previewDoc.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isLoadingPreview || Boolean(previewLoadError)}
                    onClick={() => void handleDownloadDocument(previewDoc, false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[11px] font-semibold transition cursor-pointer disabled:opacity-40"
                    title="Open in new tab"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Tab</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingDocId === previewDoc.id || Boolean(previewLoadError)}
                    onClick={() => void handleDownloadDocument(previewDoc, true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold transition cursor-pointer disabled:opacity-40"
                    title="Download file"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePreview}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-300">
                <p>
                  {t('director.modal.docCategory')} <strong className="text-white">{previewDoc.type}</strong>
                </p>
                <p>
                  {t('director.modal.docSize')} <strong className="text-white">{previewDoc.size}</strong>
                </p>
                <p>
                  {t('director.modal.docHrScrutiny')} <strong className="text-emerald-400">{previewDoc.status}</strong>
                </p>
              </div>

              {isLoadingPreview && (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-300 bg-slate-950/60 rounded-xl border border-slate-800">
                  <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
                  <span className="text-[11px]">Loading document from cloud storage...</span>
                </div>
              )}

              {!isLoadingPreview && previewBlobUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                  {previewContentType.startsWith('image/') ? (
                    <img
                      src={previewBlobUrl}
                      alt={previewDoc.name}
                      className="max-h-96 w-full object-contain bg-white p-2"
                    />
                  ) : (
                    <iframe
                      src={previewBlobUrl}
                      title={previewDoc.name}
                      className="w-full h-96 bg-white"
                    />
                  )}
                </div>
              )}

              {!isLoadingPreview && previewLoadError && (
                <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-800/70 text-[11px] text-amber-200 space-y-1">
                  <p className="font-semibold">{previewLoadError}</p>
                  <p className="text-slate-300 leading-relaxed">
                    {t('director.modal.docVerificationNote', {
                      name: application.candidateName,
                      nic: application.candidateNic,
                      jobCode: application.jobCode,
                    })}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Director Board Decision Section */}
        {canDecide ? (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {t('director.modal.remarksLabel')}
                </label>
                <span className="text-[10px] text-slate-400">
                  {t('director.modal.remarksHint')}
                </span>
              </div>

              {/* Quick Preset Chips */}
              <div className="flex flex-wrap gap-1.5 mb-2">
                {remarkPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setBoardRemarks(preset);
                      if (validationError) setValidationError('');
                    }}
                    className="text-[10px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 hover:text-sky-800 border border-slate-200/80 text-slate-600 transition cursor-pointer text-left"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={boardRemarks}
                onChange={(e) => {
                  setBoardRemarks(e.target.value);
                  if (validationError) setValidationError('');
                }}
                placeholder={t('director.modal.remarksPlaceholder')}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
              />
              {validationError && (
                <p className="text-xs text-rose-600 font-semibold mt-1">{validationError}</p>
              )}
            </div>

            {pendingAction ? (
              <div
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  pendingAction === 'Approved'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : pendingAction === 'Returned to HR'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {t('director.modal.confirmPrompt', {
                      action: decisionLabelMap[pendingAction],
                      name: application.candidateName,
                      ref: application.referenceNo,
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setPendingAction(null)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    {t('common.back')}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDecision}
                    className={`px-3.5 py-1.5 rounded-lg text-white font-semibold cursor-pointer ${
                      pendingAction === 'Approved'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : pendingAction === 'Returned to HR'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-rose-600 hover:bg-rose-700'
                    }`}
                  >
                    {t('director.modal.confirmBtn', { action: decisionLabelMap[pendingAction] })}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  {t('common.close')}
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestDecision('Returned to HR')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('director.modal.returnToHr')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestDecision('Rejected')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{t('director.modal.rejectCandidate')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestDecision('Approved')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t('director.modal.approveAppointment')}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            {application.boardRemarks && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                <strong className="text-slate-900 block mb-0.5">{t('director.modal.recordedRemarks')}</strong>
                {application.boardRemarks}
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
