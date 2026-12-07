package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.NotificationTemplateEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NotificationTemplateRepository extends JpaRepository<NotificationTemplateEntity, Long> {
    List<NotificationTemplateEntity> findAllByOrderByIdAsc();
    Optional<NotificationTemplateEntity> findByEventKey(String eventKey);
}
