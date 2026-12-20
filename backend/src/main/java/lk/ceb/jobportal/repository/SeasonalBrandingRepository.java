package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.SeasonalBrandingConfigEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeasonalBrandingRepository extends JpaRepository<SeasonalBrandingConfigEntity, Long> {
}
