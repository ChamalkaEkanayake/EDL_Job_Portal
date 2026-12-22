package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.ApplicationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<ApplicationEntity, Long> {
    List<ApplicationEntity> findAllByOrderByAppliedDateDescIdDesc();
    List<ApplicationEntity> findByCandidateEmailIgnoreCaseOrderByAppliedDateDescIdDesc(String email);
    List<ApplicationEntity> findDistinctByApplicantUserIdOrCandidateEmailIgnoreCase(Long applicantUserId, String email);
    Optional<ApplicationEntity> findFirstByReferenceNoIgnoreCase(String referenceNo);
    boolean existsByVacancyIdAndCandidateEmailIgnoreCase(Long vacancyId, String email);
    long countByVacancyId(Long vacancyId);
    long countByVacancyIdAndAppliedDateLessThanEqual(Long vacancyId, LocalDate closingDate);
}
