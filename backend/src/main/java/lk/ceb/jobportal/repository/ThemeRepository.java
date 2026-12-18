package lk.ceb.jobportal.repository;

import jakarta.persistence.LockModeType;
import lk.ceb.jobportal.entity.ThemeConfigEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface ThemeRepository extends JpaRepository<ThemeConfigEntity, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM ThemeConfigEntity t WHERE t.id = 1")
    Optional<ThemeConfigEntity> findSingletonForUpdate();
}
