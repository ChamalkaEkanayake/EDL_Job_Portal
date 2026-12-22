package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {
    Optional<UserEntity> findByEmailIgnoreCase(String email);
    Optional<UserEntity> findFirstByNameIgnoreCase(String name);
    boolean existsByEmailIgnoreCase(String email);
}
