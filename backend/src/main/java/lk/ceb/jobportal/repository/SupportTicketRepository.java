package lk.ceb.jobportal.repository;

import lk.ceb.jobportal.entity.SupportTicketEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportTicketRepository extends JpaRepository<SupportTicketEntity, Long> {
    List<SupportTicketEntity> findAllByOrderByCreatedAtDescIdDesc();
    List<SupportTicketEntity> findByApplicantEmailIgnoreCaseOrderByCreatedAtDescIdDesc(String applicantEmail);
    long deleteByApplicantEmailIgnoreCase(String applicantEmail);
}
