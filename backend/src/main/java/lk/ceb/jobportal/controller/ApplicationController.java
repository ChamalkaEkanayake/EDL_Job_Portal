package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.PortalDtos.*;
import lk.ceb.jobportal.entity.*;
import lk.ceb.jobportal.repository.ApplicationRepository;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.repository.VacancyRepository;
import lk.ceb.jobportal.service.EmailService;
import lk.ceb.jobportal.service.EmailService.BoardApprovalEmailPayload;
import lk.ceb.jobportal.service.PortalMapperService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationRepository applicationRepository;
    private final VacancyRepository vacancyRepository;
    private final UserRepository userRepository;
    private final PortalMapperService mapper;
    private final EmailService emailService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<HrApplicationDto>> listAll(Authentication authentication) {
        UserEntity user = requireUser(authentication);
        List<ApplicationEntity> rows = user.getRole() == UserRole.APPLICANT
                ? applicationRepository.findByCandidateEmailIgnoreCaseOrderByAppliedDateDescIdDesc(user.getEmail())
                : applicationRepository.findAllByOrderByAppliedDateDescIdDesc();
        return ResponseEntity.ok(rows.stream().map(mapper::toHrApplicationDto).toList());
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ApplicantApplicationDto> submit(
            @RequestBody SubmitApplicationRequest req,
            Authentication authentication
    ) {
        UserEntity user = requireUser(authentication);
        Long vacancyId = Long.parseLong(req.vacancyId());
        VacancyEntity vacancy = vacancyRepository.findById(vacancyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vacancy not found"));

        if (applicationRepository.existsByVacancyIdAndCandidateEmailIgnoreCase(vacancyId, user.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied for this vacancy.");
        }

        CandidateProfileEntity profile = mapper.getOrCreateProfile(user);
        String refNo = "EDL-2026-" + String.format("%04d", (int) (applicationRepository.count() + 101));

        String candidateGender = "Male".equalsIgnoreCase(profile.getGender())
                ? "Male"
                : "Female".equalsIgnoreCase(profile.getGender())
                        ? "Female"
                        : "Other";

        String eduSummary = (req.qualificationSummary() != null && !req.qualificationSummary().isBlank())
                ? req.qualificationSummary().trim()
                : !profile.getEducations().isEmpty()
                        ? profile.getEducations().get(0).getTitle()
                        : "Relevant Technical / Academic Qualifications";

        ApplicationEntity app = ApplicationEntity.builder()
                .referenceNo(refNo)
                .vacancy(vacancy)
                .applicantUser(user)
                .candidateName(req.candidateName() != null && !req.candidateName().isBlank()
                        ? req.candidateName().trim()
                        : user.getName())
                .candidateNic(profile.getNic() != null && !profile.getNic().isBlank()
                        ? profile.getNic()
                        : "Pending NIC")
                .candidateEmail(user.getEmail())
                .candidatePhone(profile.getPhone())
                .age(mapper.calculateAge(profile.getDob()))
                .gender(candidateGender)
                .district(profile.getDistrict() != null && !profile.getDistrict().isBlank()
                        ? profile.getDistrict()
                        : "Colombo")
                .educationSummary(eduSummary)
                .experienceYears(req.experienceYears() != null ? req.experienceYears() : 0)
                .status("Submitted")
                .statusRemark("Application submitted via EDL Online Portal. Pending initial HR scrutiny.")
                .appliedDate(LocalDate.now())
                .build();

        List<String> docs = (req.documentsSubmitted() != null && !req.documentsSubmitted().isEmpty())
                ? req.documentsSubmitted()
                : List.of("Candidate_CV.pdf");

        for (int i = 0; i < docs.size(); i++) {
            app.getDocuments().add(ApplicationDocumentEntity.builder()
                    .application(app)
                    .name(docs.get(i))
                    .docType(i == 0 ? "CV" : "Supporting")
                    .status("Pending")
                    .fileSize("1.2 MB")
                    .build());
        }

        app.getTimeline().add(ApplicationTimelineEntity.builder()
                .application(app)
                .eventTime(LocalDateTime.now())
                .status("Submitted")
                .title("Application Submitted Online")
                .note("Logged in EDL Job Portal (" + vacancy.getJobCode() + ").")
                .actor(app.getCandidateName())
                .build());

        ApplicationEntity saved = applicationRepository.save(app);

        mapper.pushPortalNotification(
                "HR",
                null,
                "New Application Submitted: " + saved.getCandidateName() + " (" + refNo + ")",
                "Application",
                "Pending Scrutiny",
                true,
                "/hr/applications"
        );
        mapper.pushPortalNotification(
                "APPLICANT",
                user.getEmail(),
                "Application Ref #" + refNo + " submitted for " + vacancy.getTitle(),
                "Application",
                "Submitted",
                false,
                "/applicant/applications?appId=" + saved.getId()
        );
        mapper.appendAudit(
                saved.getCandidateName(),
                "APPLICANT",
                "Submitted Job Application",
                refNo + " (" + vacancy.getTitle() + ")",
                "RECRUITMENT",
                "INFO",
                "Submitted " + docs.size() + " document(s) for " + vacancy.getJobCode() + "."
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toApplicantApplicationDto(saved));
    }

    @PostMapping("/{id}/resubmit")
    @Transactional
    public ResponseEntity<ApplicantApplicationDto> resubmit(
            @PathVariable Long id,
            @RequestBody ResubmitDocumentsRequest req,
            Authentication authentication
    ) {
        UserEntity user = requireUser(authentication);
        ApplicationEntity app = applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found"));

        if (!app.getCandidateEmail().equalsIgnoreCase(user.getEmail())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your application");
        }

        app.setStatus("Under HR Review");
        app.setStatusRemark(
                "Candidate uploaded: " + req.uploadedFile() +
                        (req.applicantNote() != null && !req.applicantNote().isBlank()
                                ? " — \"" + req.applicantNote().trim() + "\""
                                : "")
        );
        app.setRequestedDocLabel(null);
        app.setRequestedInfoNote(null);

        app.getDocuments().add(ApplicationDocumentEntity.builder()
                .application(app)
                .name(req.uploadedFile())
                .docType("Clarification Upload")
                .status("Under Review")
                .fileSize("1.1 MB")
                .build());

        app.getTimeline().add(ApplicationTimelineEntity.builder()
                .application(app)
                .eventTime(LocalDateTime.now())
                .status("Under HR Review")
                .title("Supporting Documents Re-submitted")
                .note("Uploaded " + req.uploadedFile() + " for HR review.")
                .actor(user.getName())
                .build());

        ApplicationEntity saved = applicationRepository.save(app);

        mapper.pushPortalNotification(
                "HR",
                null,
                "Candidate Re-submitted Documents (" + saved.getReferenceNo() + "): " + req.uploadedFile(),
                "Application",
                "Needs Scrutiny",
                true,
                "/hr/applications"
        );
        mapper.appendAudit(
                user.getName(),
                "APPLICANT",
                "Re-submitted Application Documents",
                saved.getReferenceNo() + " (" + req.uploadedFile() + ")",
                "RECRUITMENT",
                "INFO",
                "Clarification document uploaded for HR review."
        );

        return ResponseEntity.ok(mapper.toApplicantApplicationDto(saved));
    }

    @PostMapping("/{id}/withdraw")
    @Transactional
    public ResponseEntity<Map<String, String>> withdraw(
            @PathVariable Long id,
            Authentication authentication
    ) {
        UserEntity user = requireUser(authentication);
        ApplicationEntity app = applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found"));

        if (!app.getCandidateEmail().equalsIgnoreCase(user.getEmail())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your application");
        }

        String ref = app.getReferenceNo();
        String title = app.getVacancy().getTitle();
        applicationRepository.delete(app);

        mapper.appendAudit(
                user.getName(),
                "APPLICANT",
                "Withdrew Job Application",
                ref + " (" + title + ")",
                "RECRUITMENT",
                "WARNING",
                "Candidate withdrew application before shortlist."
        );

        return ResponseEntity.ok(Map.of("message", "Application withdrawn"));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<HrApplicationDto> updateByStaff(
            @PathVariable Long id,
            @RequestBody UpdateApplicationRequest req,
            Authentication authentication
    ) {
        UserEntity actor = requireStaff(authentication);
        ApplicationEntity app = applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found"));

        String prevStatus = app.getStatus();
        if (req.status() != null && !req.status().isBlank()) app.setStatus(req.status());
        app.setStatusRemark(req.statusRemark());
        app.setIneligibleReason(req.ineligibleReason());
        app.setRequestedDocLabel(req.requestedDocLabel());
        app.setRequestedInfoNote(req.requestedInfoNote());
        if (req.examMarks() != null) app.setExamMarks(req.examMarks());
        if (req.interviewMarks() != null) app.setInterviewMarks(req.interviewMarks());
        if (req.meritRank() != null) app.setMeritRank(req.meritRank());
        if (req.hrRemarks() != null) app.setHrRemarks(req.hrRemarks());
        if (req.boardRemarks() != null) app.setBoardRemarks(req.boardRemarks());

        if (req.callLetter() != null) {
            app.setCallLetterType(req.callLetter().type());
            app.setCallLetterDate(req.callLetter().date());
            app.setCallLetterTime(req.callLetter().time());
            app.setCallLetterVenue(req.callLetter().venue());
            app.setCallLetterIndex(req.callLetter().indexNo());
            app.setCallLetterInstructions(mapper.joinLines(req.callLetter().instructions()));
        }

        if (req.documents() != null) {
            app.getDocuments().clear();
            for (HrDocumentDto d : req.documents()) {
                app.getDocuments().add(ApplicationDocumentEntity.builder()
                        .application(app)
                        .name(d.name())
                        .docType(d.type())
                        .status(d.status())
                        .fileSize(d.size())
                        .build());
            }
        }

        boolean statusChanged = req.status() != null && !req.status().equals(prevStatus);
        if (statusChanged || (req.timelineTitle() != null && !req.timelineTitle().isBlank())) {
            app.getTimeline().add(ApplicationTimelineEntity.builder()
                    .application(app)
                    .eventTime(LocalDateTime.now())
                    .status(app.getStatus())
                    .title(req.timelineTitle() != null && !req.timelineTitle().isBlank()
                            ? req.timelineTitle()
                            : "Application Status Updated: " + app.getStatus())
                    .note(req.timelineNote() != null
                            ? req.timelineNote()
                            : (req.statusRemark() != null ? req.statusRemark() : ""))
                    .actor(actor.getName())
                    .build());
        }

        ApplicationEntity saved = applicationRepository.save(app);

        if (statusChanged) {
            String notifTitle = "Application " + saved.getReferenceNo() + " Status: " + saved.getStatus();
            if ("Eligible".equalsIgnoreCase(saved.getStatus())) {
                String callMode = mapper.resolveCallMode(
                        saved.getVacancy(),
                        mapper.countApplicantsForVacancy(saved.getVacancy())
                );
                notifTitle = "INTERVIEW".equals(callMode)
                        ? "CV Approved (" + saved.getReferenceNo() + "): Selected directly for the Selection Interview (no exam required). Your call letter will follow shortly."
                        : "CV Approved (" + saved.getReferenceNo() + "): Selected for the Competitive Written Examination. Your exam call letter will follow shortly.";
            } else if ("Requires Further Information".equalsIgnoreCase(saved.getStatus())
                    && saved.getRequestedDocLabel() != null
                    && !saved.getRequestedDocLabel().isBlank()) {
                notifTitle = "Action Required (" + saved.getReferenceNo() + "): " + saved.getRequestedDocLabel();
            }

            mapper.pushPortalNotification(
                    "APPLICANT",
                    saved.getCandidateEmail(),
                    notifTitle,
                    "Application",
                    saved.getStatus(),
                    "Requires Further Information".equalsIgnoreCase(saved.getStatus())
                            || "Shortlisted".equalsIgnoreCase(saved.getStatus())
                            || "Eligible".equalsIgnoreCase(saved.getStatus()),
                    "/applicant/applications?appId=" + saved.getId()
            );
            if ("Approved".equalsIgnoreCase(saved.getStatus())) {
                emailService.sendBoardApprovalEmail(
                        buildApprovalEmailPayload(saved, saved.getBoardRemarks() != null ? saved.getBoardRemarks() : saved.getStatusRemark())
                );
            }
        }

        return ResponseEntity.ok(mapper.toHrApplicationDto(saved));
    }

    @PostMapping("/board-decision")
    @Transactional
    public ResponseEntity<List<HrApplicationDto>> boardDecision(
            @RequestBody BoardDecisionRequest req,
            Authentication authentication
    ) {
        UserEntity actor = requireStaff(authentication);
        String nextStatus = switch (req.decision()) {
            case "Approved" -> "Approved";
            case "Rejected" -> "Rejected";
            default -> "Shortlisted";
        };

        List<Long> ids = req.applicationIds().stream().map(Long::parseLong).toList();
        List<ApplicationEntity> targets = applicationRepository.findAllById(ids);

        String titleLabel = switch (req.decision()) {
            case "Approved" -> "Board Approved for Appointment";
            case "Rejected" -> "Application Not Selected by Board";
            default -> "Returned to HR by Director Board";
        };

        String remarks = (req.boardRemarks() != null && !req.boardRemarks().isBlank())
                ? req.boardRemarks().trim()
                : titleLabel;

        List<BoardApprovalEmailPayload> approvalEmails = new ArrayList<>();

        for (ApplicationEntity app : targets) {
            app.setStatus(nextStatus);
            app.setBoardRemarks(remarks);
            app.setStatusRemark(remarks);
            app.getTimeline().add(ApplicationTimelineEntity.builder()
                    .application(app)
                    .eventTime(LocalDateTime.now())
                    .status(nextStatus)
                    .title(titleLabel)
                    .note(remarks)
                    .actor(actor.getName())
                    .build());

            if ("Approved".equals(req.decision()) || "Rejected".equals(req.decision())) {
                mapper.pushPortalNotification(
                        "APPLICANT",
                        app.getCandidateEmail(),
                        "Board Decision (" + app.getReferenceNo() + "): " + nextStatus,
                        "Approval",
                        nextStatus,
                        "Approved".equals(req.decision()),
                        "/applicant/applications?appId=" + app.getId()
                );
            }
            if ("Approved".equals(req.decision())) {
                approvalEmails.add(buildApprovalEmailPayload(app, remarks));
            }
        }

        applicationRepository.saveAll(targets);

        approvalEmails.forEach(emailService::sendBoardApprovalEmail);

        if (!targets.isEmpty()) {
            mapper.pushPortalNotification(
                    "HR",
                    null,
                    "Director Board " + req.decision() + " " + targets.size() + " Candidate Docket(s)",
                    "Approval",
                    req.decision(),
                    "Returned to HR".equals(req.decision()),
                    "/hr/shortlist"
            );
            mapper.appendAudit(
                    actor.getName(),
                    actor.getRole().name(),
                    "Director Board " + req.decision(),
                    targets.size() + " application(s)",
                    "APPROVAL",
                    "Rejected".equals(req.decision()) ? "WARNING" : "INFO",
                    remarks
            );
        }

        return ResponseEntity.ok(
                applicationRepository.findAllByOrderByAppliedDateDescIdDesc()
                        .stream()
                        .map(mapper::toHrApplicationDto)
                        .toList()
        );
    }

    private BoardApprovalEmailPayload buildApprovalEmailPayload(ApplicationEntity app, String remarks) {
        VacancyEntity vac = app.getVacancy();
        return new BoardApprovalEmailPayload(
                app.getCandidateEmail(),
                app.getCandidateName(),
                app.getReferenceNo(),
                vac != null ? vac.getTitle() : "EDL Position",
                vac != null ? vac.getDepartment() : "Electricity Distribution Lanka",
                LocalDate.now().toString(),
                remarks
        );
    }

    private UserEntity requireUser(Authentication auth) {
        return userRepository.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private UserEntity requireStaff(Authentication auth) {
        UserEntity user = requireUser(auth);
        if (user.getRole() == UserRole.APPLICANT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Staff permission required");
        }
        return user;
    }
}
