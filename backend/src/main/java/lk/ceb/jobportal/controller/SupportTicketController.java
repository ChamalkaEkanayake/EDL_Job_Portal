package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.PortalDtos.CreateSupportTicketRequest;
import lk.ceb.jobportal.dto.PortalDtos.RespondSupportTicketRequest;
import lk.ceb.jobportal.dto.PortalDtos.SupportTicketDto;
import lk.ceb.jobportal.entity.SupportTicketEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.SupportTicketRepository;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.service.PortalMapperService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/support")
@RequiredArgsConstructor
public class SupportTicketController {

    private final SupportTicketRepository supportTicketRepository;
    private final UserRepository userRepository;
    private final PortalMapperService mapper;

    @GetMapping
    public ResponseEntity<List<SupportTicketDto>> list(Authentication authentication) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        List<SupportTicketEntity> rows = user.getRole() == UserRole.APPLICANT
                ? supportTicketRepository.findByApplicantEmailIgnoreCaseOrderByCreatedAtDescIdDesc(user.getEmail())
                : supportTicketRepository.findAllByOrderByCreatedAtDescIdDesc();

        return ResponseEntity.ok(rows.stream().map(mapper::toSupportTicketDto).toList());
    }

    @PostMapping
    @Transactional
    public ResponseEntity<SupportTicketDto> create(
            @RequestBody CreateSupportTicketRequest req,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        String assignedRole = ("NIC_CORRECTION".equalsIgnoreCase(req.category())
                || "TECHNICAL_ISSUE".equalsIgnoreCase(req.category()))
                ? "ADMIN"
                : "HR";

        String ticketNo = "SUP-2026-" + (101 + supportTicketRepository.count());

        SupportTicketEntity saved = supportTicketRepository.save(SupportTicketEntity.builder()
                .ticketNo(ticketNo)
                .applicantName(req.applicantName() != null && !req.applicantName().isBlank()
                        ? req.applicantName().trim()
                        : user.getName())
                .applicantEmail(user.getEmail())
                .category(req.category())
                .assignedRole(assignedRole)
                .referenceNo(req.referenceNo() != null && !req.referenceNo().isBlank() ? req.referenceNo().trim() : null)
                .subject(req.subject().trim())
                .message(req.message().trim())
                .status("OPEN")
                .build());

        String targetPath = "HR".equals(assignedRole)
                ? "/hr/support?ticketId=" + saved.getId()
                : "/admin/support?ticketId=" + saved.getId();

        mapper.pushPortalNotification(
                assignedRole,
                null,
                "New Support Inquiry " + ticketNo + ": " + saved.getSubject(),
                "Support",
                "Open",
                true,
                targetPath
        );
        mapper.appendAudit(
                saved.getApplicantName(),
                "APPLICANT",
                "Submitted Support Inquiry",
                ticketNo + " -> " + assignedRole,
                "ADMIN".equals(assignedRole) ? "SYSTEM" : "RECRUITMENT",
                "INFO",
                saved.getSubject()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toSupportTicketDto(saved));
    }

    @PostMapping("/{id}/respond")
    @Transactional
    public ResponseEntity<SupportTicketDto> respond(
            @PathVariable Long id,
            @RequestBody RespondSupportTicketRequest req,
            Authentication authentication
    ) {
        UserEntity actor = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        if (actor.getRole() != UserRole.HR && actor.getRole() != UserRole.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only HR or Admin can respond");
        }

        SupportTicketEntity ticket = supportTicketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Support ticket not found"));

        String nextStatus = req.status() != null && !req.status().isBlank() ? req.status() : "RESOLVED";
        ticket.setStatus(nextStatus);
        if (req.staffReply() != null && !req.staffReply().isBlank()) {
            ticket.setStaffReply(req.staffReply().trim());
        }
        ticket.setRespondedBy(actor.getName());
        ticket.setRespondedRole(actor.getRole().name());

        SupportTicketEntity saved = supportTicketRepository.save(ticket);

        String statusLabel = "RESOLVED".equals(nextStatus)
                ? "Resolved"
                : "IN_PROGRESS".equals(nextStatus) ? "In Progress" : "Updated";

        mapper.pushPortalNotification(
                "APPLICANT",
                saved.getApplicantEmail(),
                "Helpdesk Response (" + saved.getTicketNo() + "): " + saved.getSubject(),
                "Support",
                statusLabel + " by " + actor.getRole().name(),
                !"RESOLVED".equals(nextStatus),
                "/applicant/support?ticketId=" + saved.getId()
        );
        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Support Ticket " + statusLabel,
                saved.getTicketNo() + " (" + saved.getApplicantEmail() + ")",
                actor.getRole() == UserRole.ADMIN ? "SYSTEM" : "RECRUITMENT",
                "INFO",
                saved.getStaffReply()
        );

        return ResponseEntity.ok(mapper.toSupportTicketDto(saved));
    }
}
