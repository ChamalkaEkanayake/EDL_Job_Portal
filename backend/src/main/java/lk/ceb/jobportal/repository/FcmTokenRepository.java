package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.FcmTokenEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FcmTokenRepository extends JpaRepository<FcmTokenEntity, Long> {

    Optional<FcmTokenEntity> findByToken(String token);

    List<FcmTokenEntity> findByUserEmailIgnoreCase(String userEmail);

    List<FcmTokenEntity> findByUserRoleIgnoreCase(String userRole);

    void deleteByToken(String token);

    long deleteByUserEmailIgnoreCase(String userEmail);
}
