package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.ThemeChangeHistoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ThemeChangeHistoryRepository extends JpaRepository<ThemeChangeHistoryEntity, Long> {
    List<ThemeChangeHistoryEntity> findTop30ByOrderByChangedAtDescIdDesc();
}
