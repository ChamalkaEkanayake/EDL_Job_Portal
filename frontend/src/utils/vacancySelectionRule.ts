import type { HrApplication, JobVacancy, ResolvedCallMode, VacancySelectionMode } from '../types';

export interface VacancySelectionEvaluation {
  threshold: number;
  selectionMode: VacancySelectionMode;
  applicantCount: number;
  resolvedCallMode: ResolvedCallMode;
}

/**
 * Evaluates HR's internal vacancy selection rule (hidden from applicants).
 * Uses applications submitted on or before the vacancy closing date when available.
 */
export function resolveVacancySelectionRule(
  vacancy: JobVacancy | undefined,
  applications: HrApplication[]
): VacancySelectionEvaluation {
  const threshold =
    vacancy?.examThreshold && vacancy.examThreshold > 0 ? vacancy.examThreshold : 50;
  const selectionMode: VacancySelectionMode = vacancy?.selectionMode || 'AUTO';

  const localCount = vacancy
    ? applications.filter(
        (a) =>
          a.vacancyId === vacancy.id &&
          (!vacancy.closingDate || !a.appliedDate || a.appliedDate <= vacancy.closingDate)
      ).length
    : 0;

  const applicantCount =
    typeof vacancy?.applicantCount === 'number'
      ? Math.max(vacancy.applicantCount, localCount)
      : localCount;

  let resolvedCallMode: ResolvedCallMode;
  if (selectionMode === 'EXAM') {
    resolvedCallMode = 'EXAM';
  } else if (selectionMode === 'INTERVIEW') {
    resolvedCallMode = 'INTERVIEW';
  } else if (vacancy?.resolvedCallMode && localCount <= (vacancy.applicantCount ?? 0)) {
    resolvedCallMode = vacancy.resolvedCallMode;
  } else {
    resolvedCallMode = applicantCount > threshold ? 'EXAM' : 'INTERVIEW';
  }

  return {
    threshold,
    selectionMode,
    applicantCount,
    resolvedCallMode,
  };
}

/**
 * Candidate-safe status message sent after CV approval.
 * Intentionally excludes applicant counts and internal threshold details.
 */
export function getCandidateApprovalStatusRemark(callMode: ResolvedCallMode): string {
  return callMode === 'INTERVIEW'
    ? 'CV Approved. You have been shortlisted directly for the Selection Interview (no written exam required). Your interview call letter will follow shortly.'
    : 'CV Approved. You are eligible for the Competitive Written Examination. Your exam call letter and schedule will follow shortly.';
}
