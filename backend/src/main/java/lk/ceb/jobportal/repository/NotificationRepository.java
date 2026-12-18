package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.NotificationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<NotificationEntity, Long> {
    List<NotificationEntity> findAllByOrderByCreatedAtDescIdDesc();
    long deleteByTargetEmailIgnoreCase(String targetEmail);
}
