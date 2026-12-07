package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.VacancyEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VacancyRepository extends JpaRepository<VacancyEntity, Long> {
    List<VacancyEntity> findAllByOrderByCreatedAtDescIdDesc();
    List<VacancyEntity> findByStatusOrderByClosingDateAsc(String status);
}
