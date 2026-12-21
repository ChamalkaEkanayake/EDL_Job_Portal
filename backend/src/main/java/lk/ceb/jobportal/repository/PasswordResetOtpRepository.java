package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.PasswordResetOtpEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PasswordResetOtpRepository extends JpaRepository<PasswordResetOtpEntity, Long> {
    Optional<PasswordResetOtpEntity> findByEmailIgnoreCase(String email);

    void deleteByEmailIgnoreCase(String email);
}
