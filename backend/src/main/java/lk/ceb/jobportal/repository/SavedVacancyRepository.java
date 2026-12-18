package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.SavedVacancyEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SavedVacancyRepository extends JpaRepository<SavedVacancyEntity, Long> {
    List<SavedVacancyEntity> findByUserEmailIgnoreCaseOrderByCreatedAtDesc(String userEmail);
    Optional<SavedVacancyEntity> findByUserEmailIgnoreCaseAndVacancyId(String userEmail, Long vacancyId);
    long deleteByUserEmailIgnoreCase(String userEmail);
}
