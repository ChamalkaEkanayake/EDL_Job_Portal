import React, { useState } from 'react';
import {
  X,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import type { EducationEntry } from '../../data/mockRecruitmentData';
import type { CvParseResult } from '../../utils/portalStorage';

interface CvImportModalProps {
  result: CvParseResult;
  existingEducations: EducationEntry[];
  onClose: () => void;
  onImport: (selected: EducationEntry[], alsoSaveCvToVault: boolean) => void;
  onSwitchToManual: () => void;
}

export const CvImportModal: React.FC<CvImportModalProps> = ({
  result,
  existingEducations,
  onClose,
  onImport,
  onSwitchToManual,
}) => {
  const existingKeys = new Set(
    existingEducations.map((e) => `${e.title.trim().toLowerCase()}|${e.institution.trim().toLowerCase()}`)
  );

  const [drafts, setDrafts] = useState<EducationEntry[]>(() => result.qualifications);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    result.qualifications
      .filter((q) => !existingKeys.has(`${q.title.trim().toLowerCase()}|${q.institution.trim().toLowerCase()}`))
      .map((q) => q.id)
  );
  const [alsoSaveVault, setAlsoSaveVault] = useState(true);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const updateDraft = (id: string, patch: Partial<EducationEntry>) => {
    setDrafts((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const selectedEntries = drafts.filter((d) => selectedIds.includes(d.id) && d.title.trim());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                Extracted Qualifications from CV
              </h3>
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate mt-0.5">
                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate font-medium text-slate-700">{result.fileName}</span>
                <span>•</span>
                <span>{result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'} scanned</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {drafts.length === 0 ? (
            <div className="p-6 rounded-2xl bg-amber-50/70 border border-amber-200 text-center space-y-3">
              <AlertCircle className="w-9 h-9 text-amber-500 mx-auto" />
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  No Structured Qualifications Detected
                </h4>
                <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto leading-relaxed">
                  {result.message} Scanned image-only PDFs or multi-column graphic templates may not contain extractable qualification text.
                </p>
              </div>
              <button
                type="button"
                onClick={onSwitchToManual}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Qualification Manually</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="text-slate-600">
                  Review and refine the extracted details below before importing to your profile.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedIds(drafts.map((d) => d.id))}
                    className="text-[11px] font-semibold text-sky-600 hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[11px] font-semibold text-slate-500 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {drafts.map((entry, idx) => {
                  const isChecked = selectedIds.includes(entry.id);
                  const isDuplicate = existingKeys.has(
                    `${entry.title.trim().toLowerCase()}|${entry.institution.trim().toLowerCase()}`
                  );

                  return (
                    <div
                      key={entry.id}
                      className={`p-4 rounded-2xl border transition space-y-3 ${
                        isChecked
                          ? 'bg-sky-50/30 border-sky-300 shadow-2xs'
                          : 'bg-slate-50/60 border-slate-200 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelect(entry.id)}
                            className="rounded text-sky-600 w-4 h-4"
                          />
                          <span>Detected Qualification #{idx + 1}</span>
                        </label>
                        {isDuplicate && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            Similar entry already in profile
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Qualification Title *
                          </label>
                          <input
                            type="text"
                            value={entry.title}
                            onChange={(e) => updateDraft(entry.id, { title: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Institution / University *
                          </label>
                          <input
                            type="text"
                            value={entry.institution}
                            onChange={(e) => updateDraft(entry.id, { institution: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Field of Study
                          </label>
                          <input
                            type="text"
                            value={entry.fieldOfStudy}
                            placeholder="e.g. Electrical Engineering"
                            onChange={(e) => updateDraft(entry.id, { fieldOfStudy: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                              Year
                            </label>
                            <input
                              type="text"
                              value={entry.completionYear}
                              placeholder="2024"
                              onChange={(e) =>
                                updateDraft(entry.id, { completionYear: e.target.value })
                              }
                              className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                              Class/GPA
                            </label>
                            <input
                              type="text"
                              value={entry.gradeOrClass}
                              placeholder="Hons"
                              onChange={(e) =>
                                updateDraft(entry.id, { gradeOrClass: e.target.value })
                              }
                              className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                              Body
                            </label>
                            <input
                              type="text"
                              value={entry.professionalBody || ''}
                              placeholder="IESL"
                              onChange={(e) =>
                                updateDraft(entry.id, { professionalBody: e.target.value })
                              }
                              className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={alsoSaveVault}
              onChange={(e) => setAlsoSaveVault(e.target.checked)}
              className="rounded text-sky-600"
            />
            <span>Also update CV in Document Vault</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedEntries.length === 0}
              onClick={() => onImport(selectedEntries, alsoSaveVault)}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Import Selected ({selectedEntries.length})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
