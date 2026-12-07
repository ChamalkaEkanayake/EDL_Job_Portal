package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.DepartmentEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DepartmentRepository extends JpaRepository<DepartmentEntity, Long> {
    List<DepartmentEntity> findAllByOrderByIdAsc();
    boolean existsByCodeIgnoreCase(String code);
}
