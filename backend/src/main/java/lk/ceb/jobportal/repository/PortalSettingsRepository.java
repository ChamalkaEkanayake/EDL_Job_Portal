package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.PortalSettingsEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PortalSettingsRepository extends JpaRepository<PortalSettingsEntity, Long> {
}
