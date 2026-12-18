package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.EmailVerificationOtpEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EmailVerificationOtpRepository extends JpaRepository<EmailVerificationOtpEntity, Long> {
    Optional<EmailVerificationOtpEntity> findByEmailIgnoreCase(String email);
    void deleteByEmailIgnoreCase(String email);
}
