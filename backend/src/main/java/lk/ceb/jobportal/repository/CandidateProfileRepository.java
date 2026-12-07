package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.CandidateProfileEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CandidateProfileRepository extends JpaRepository<CandidateProfileEntity, Long> {
    Optional<CandidateProfileEntity> findByUserEmailIgnoreCase(String email);
    Optional<CandidateProfileEntity> findByUserId(Long userId);
}
