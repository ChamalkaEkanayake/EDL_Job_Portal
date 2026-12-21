package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.PortalDtos.VacancyDto;
import lk.ceb.jobportal.dto.PortalDtos.VacancyRequest;
import lk.ceb.jobportal.entity.SavedVacancyEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.entity.VacancyEntity;
import lk.ceb.jobportal.repository.SavedVacancyRepository;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.repository.VacancyRepository;
import lk.ceb.jobportal.service.PortalMapperService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/vacancies")
@RequiredArgsConstructor
public class VacancyController {

    private final VacancyRepository vacancyRepository;
    private final SavedVacancyRepository savedVacancyRepository;
    private final UserRepository userRepository;
    private final PortalMapperService mapper;

    @GetMapping
    public ResponseEntity<List<VacancyDto>> list(Authentication authentication) {
        boolean staff = false;
        if (authentication != null) {
            UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName()).orElse(null);
            staff = user != null && user.getRole() != UserRole.APPLICANT;
        }
        List<VacancyEntity> rows = staff
                ? vacancyRepository.findAllByOrderByCreatedAtDescIdDesc()
                : vacancyRepository.findByStatusOrderByClosingDateAsc("PUBLISHED");
        final boolean includeRule = staff;
        return ResponseEntity.ok(rows.stream().map(v -> mapper.toVacancyDto(v, includeRule)).toList());
    }

    @GetMapping("/published")
    public ResponseEntity<List<VacancyDto>> published() {
        return ResponseEntity.ok(
                vacancyRepository.findByStatusOrderByClosingDateAsc("PUBLISHED")
                        .stream()
                        .map(v -> mapper.toVacancyDto(v, false))
                        .toList()
        );
    }

    @PostMapping
    @Transactional
    public ResponseEntity<VacancyDto> create(
            @RequestBody VacancyRequest req,
            Authentication authentication
    ) {
        UserEntity actor = requireStaff(authentication);
        String status = req.status() != null ? req.status() : "DRAFT";
        int examThreshold = (req.examThreshold() != null && req.examThreshold() > 0) ? req.examThreshold() : 50;
        String selectionMode = normalizeSelectionMode(req.selectionMode());

        VacancyEntity saved = vacancyRepository.save(VacancyEntity.builder()
                .jobCode(req.jobCode().trim())
                .title(req.title().trim())
                .department(req.department().trim())
                .location(req.location().trim())
                .employmentType(req.employmentType() != null ? req.employmentType() : "Permanent")
                .vacanciesCount(req.vacanciesCount() != null ? req.vacanciesCount() : 1)
                .closingDate(LocalDate.parse(req.closingDate()))
                .description(req.description().trim())
                .qualifications(mapper.joinLines(req.qualifications()))
                .requirements(mapper.joinLines(req.requirements()))
                .status(status)
                .createdAt(LocalDate.now())
                .examThreshold(examThreshold)
                .selectionMode(selectionMode)
                .build());

        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Created Vacancy",
                saved.getJobCode() + " (" + saved.getTitle() + ")",
                "RECRUITMENT",
                "INFO",
                "Vacancy saved with status " + saved.getStatus() + "."
        );

        if ("PUBLISHED".equalsIgnoreCase(saved.getStatus())) {
            mapper.pushPortalNotification(
                    "APPLICANT",
                    null,
                    "New Vacancy Published: " + saved.getTitle() + " (" + saved.getJobCode() + ")",
                    "Vacancy",
                    "Now Open",
                    false,
                    "/applicant/vacancies?vacancyId=" + saved.getId()
            );
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toVacancyDto(saved, true));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<VacancyDto> update(
            @PathVariable Long id,
            @RequestBody VacancyRequest req,
            Authentication authentication
    ) {
        UserEntity actor = requireStaff(authentication);
        VacancyEntity vac = vacancyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vacancy not found"));

        String prevStatus = vac.getStatus();
        if (req.jobCode() != null) vac.setJobCode(req.jobCode().trim());
        if (req.title() != null) vac.setTitle(req.title().trim());
        if (req.department() != null) vac.setDepartment(req.department().trim());
        if (req.location() != null) vac.setLocation(req.location().trim());
        if (req.employmentType() != null) vac.setEmploymentType(req.employmentType());
        if (req.vacanciesCount() != null) vac.setVacanciesCount(req.vacanciesCount());
        if (req.closingDate() != null && !req.closingDate().isBlank()) {
            vac.setClosingDate(LocalDate.parse(req.closingDate()));
        }
        if (req.description() != null) vac.setDescription(req.description().trim());
        if (req.qualifications() != null) vac.setQualifications(mapper.joinLines(req.qualifications()));
        if (req.requirements() != null) vac.setRequirements(mapper.joinLines(req.requirements()));
        if (req.status() != null) vac.setStatus(req.status());
        if (req.examThreshold() != null && req.examThreshold() > 0) vac.setExamThreshold(req.examThreshold());
        if (req.selectionMode() != null && !req.selectionMode().isBlank()) {
            vac.setSelectionMode(normalizeSelectionMode(req.selectionMode()));
        }

        VacancyEntity saved = vacancyRepository.save(vac);

        if (!"PUBLISHED".equalsIgnoreCase(prevStatus) && "PUBLISHED".equalsIgnoreCase(saved.getStatus())) {
            mapper.pushPortalNotification(
                    "APPLICANT",
                    null,
                    "New Vacancy Published: " + saved.getTitle() + " (" + saved.getJobCode() + ")",
                    "Vacancy",
                    "Now Open",
                    false,
                    "/applicant/vacancies?vacancyId=" + saved.getId()
            );
        }

        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Updated Vacancy",
                saved.getJobCode(),
                "RECRUITMENT",
                "INFO",
                "Updated vacancy details (status: " + saved.getStatus() + ")."
        );

        return ResponseEntity.ok(mapper.toVacancyDto(saved, true));
    }

    @PatchMapping("/{id}/status")
    @Transactional
    public ResponseEntity<VacancyDto> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            Authentication authentication
    ) {
        UserEntity actor = requireStaff(authentication);
        VacancyEntity vac = vacancyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vacancy not found"));

        String nextStatus = body.getOrDefault("status", vac.getStatus());
        String prevStatus = vac.getStatus();
        vac.setStatus(nextStatus);
        VacancyEntity saved = vacancyRepository.save(vac);

        if (!"PUBLISHED".equalsIgnoreCase(prevStatus) && "PUBLISHED".equalsIgnoreCase(nextStatus)) {
            mapper.pushPortalNotification(
                    "APPLICANT",
                    null,
                    "New Vacancy Published: " + saved.getTitle() + " (" + saved.getJobCode() + ")",
                    "Vacancy",
                    "Now Open",
                    false,
                    "/applicant/vacancies?vacancyId=" + saved.getId()
            );
        }

        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Changed Vacancy Status",
                saved.getJobCode(),
                "RECRUITMENT",
                "INFO",
                prevStatus + " -> " + nextStatus
        );

        return ResponseEntity.ok(mapper.toVacancyDto(saved, true));
    }

    @PostMapping("/{id}/toggle-save")
    @Transactional
    public ResponseEntity<Map<String, Object>> toggleSave(
            @PathVariable Long id,
            Authentication authentication
    ) {
        String email = authentication.getName().trim().toLowerCase();
        Optional<SavedVacancyEntity> existing =
                savedVacancyRepository.findByUserEmailIgnoreCaseAndVacancyId(email, id);

        boolean isSaved;
        if (existing.isPresent()) {
            savedVacancyRepository.delete(existing.get());
            isSaved = false;
        } else {
            savedVacancyRepository.save(SavedVacancyEntity.builder()
                    .userEmail(email)
                    .vacancyId(id)
                    .build());
            isSaved = true;
        }

        List<String> savedIds = savedVacancyRepository.findByUserEmailIgnoreCaseOrderByCreatedAtDesc(email)
                .stream()
                .map(SavedVacancyEntity::getVacancyId)
                .map(String::valueOf)
                .toList();

        return ResponseEntity.ok(Map.of("savedIds", savedIds, "isSaved", isSaved));
    }

    private String normalizeSelectionMode(String mode) {
        if (mode == null) return "AUTO";
        String clean = mode.trim().toUpperCase();
        if ("EXAM".equals(clean) || "INTERVIEW".equals(clean)) {
            return clean;
        }
        return "AUTO";
    }

    private UserEntity requireStaff(Authentication auth) {
        UserEntity user = userRepository.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        if (user.getRole() != UserRole.HR && user.getRole() != UserRole.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only HR or Admin can manage vacancies");
        }
        return user;
    }
}
