package lk.ceb.jobportal.controller;

import jakarta.persistence.EntityManager;
import lk.ceb.jobportal.dto.PortalDtos.CandidateProfileDto;
import lk.ceb.jobportal.dto.PortalDtos.ChangePasswordRequest;
import lk.ceb.jobportal.dto.PortalDtos.CvParseResponse;
import lk.ceb.jobportal.entity.*;
import lk.ceb.jobportal.repository.ApplicationRepository;
import lk.ceb.jobportal.repository.CandidateProfileRepository;
import lk.ceb.jobportal.repository.FcmTokenRepository;
import lk.ceb.jobportal.repository.NotificationRepository;
import lk.ceb.jobportal.repository.SavedVacancyRepository;
import lk.ceb.jobportal.repository.SupportTicketRepository;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.service.B2StorageService;
import lk.ceb.jobportal.service.CvParserService;
import lk.ceb.jobportal.service.PortalEventBroadcaster;
import lk.ceb.jobportal.service.PortalMapperService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final UserRepository userRepository;
    private final CandidateProfileRepository profileRepository;
    private final ApplicationRepository applicationRepository;
    private final SavedVacancyRepository savedVacancyRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final NotificationRepository notificationRepository;
    private final FcmTokenRepository fcmTokenRepository;
    private final EntityManager entityManager;
    private final PasswordEncoder passwordEncoder;
    private final PortalMapperService mapper;
    private final CvParserService cvParserService;
    private final B2StorageService b2StorageService;
    private final PortalEventBroadcaster eventBroadcaster;

    @GetMapping
    @Transactional
    public ResponseEntity<CandidateProfileDto> getProfile(Authentication authentication) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        CandidateProfileEntity profile = mapper.getOrCreateProfile(user);
        return ResponseEntity.ok(mapper.toProfileDto(profile, user));
    }

    @PutMapping
    @Transactional
    public ResponseEntity<CandidateProfileDto> updateProfile(
            @RequestBody CandidateProfileDto dto,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        CandidateProfileEntity profile = mapper.getOrCreateProfile(user);

        if (dto.fullName() != null && !dto.fullName().isBlank()) {
            user.setName(dto.fullName().trim());
            userRepository.save(user);
        }

        profile.setNic(dto.nic());
        if (dto.dob() != null && !dto.dob().isBlank()) {
            profile.setDob(LocalDate.parse(dto.dob()));
        } else {
            profile.setDob(null);
        }
        profile.setGender(dto.gender());
        profile.setPhone(dto.phone());
        profile.setAddress(dto.address());
        profile.setDistrict(dto.district());
        profile.setProvince(dto.province());
        profile.setLatitude(dto.latitude());
        profile.setLongitude(dto.longitude());
        profile.setBio(dto.bio());

        if (dto.education() != null) {
            profile.getEducations().clear();
            dto.education().forEach(ed -> profile.getEducations().add(
                    CandidateEducationEntity.builder()
                            .profile(profile)
                            .title(ed.title())
                            .institution(ed.institution())
                            .fieldOfStudy(ed.fieldOfStudy())
                            .completionYear(ed.completionYear())
                            .gradeOrClass(ed.gradeOrClass())
                            .professionalBody(ed.professionalBody())
                            .build()
            ));
        }

        if (dto.experience() != null) {
            profile.getExperiences().clear();
            dto.experience().forEach(ex -> profile.getExperiences().add(
                    CandidateExperienceEntity.builder()
                            .profile(profile)
                            .role(ex.role())
                            .organization(ex.organization())
                            .startDate(ex.startDate())
                            .endDate(ex.endDate())
                            .currentlyWorking(ex.currentlyWorking())
                            .responsibilities(ex.responsibilities())
                            .build()
            ));
        }

        if (dto.documents() != null) {
            Map<String, CandidateVaultDocumentEntity> previousById = new HashMap<>();
            Map<String, CandidateVaultDocumentEntity> previousBySlot = new HashMap<>();
            for (CandidateVaultDocumentEntity existing : profile.getDocuments()) {
                if (existing.getId() != null) {
                    previousById.put(String.valueOf(existing.getId()), existing);
                }
                if (existing.getSlotKey() != null) {
                    previousBySlot.put(existing.getSlotKey(), existing);
                }
            }

            List<String> keysToDelete = new ArrayList<>();
            profile.getDocuments().clear();
            dto.documents().forEach(doc -> {
                CandidateVaultDocumentEntity prev = doc.id() != null
                        ? previousById.get(doc.id())
                        : null;
                if (prev == null && doc.slotKey() != null) {
                    prev = previousBySlot.get(doc.slotKey());
                }

                String preservedStoredPath = null;
                if (prev != null && prev.getStoredPath() != null && !prev.getStoredPath().isBlank()) {
                    if (doc.fileName() != null && doc.fileName().equals(prev.getFileName())) {
                        preservedStoredPath = prev.getStoredPath();
                    } else {
                        keysToDelete.add(prev.getStoredPath());
                    }
                }

                profile.getDocuments().add(
                        CandidateVaultDocumentEntity.builder()
                                .profile(profile)
                                .slotKey(doc.slotKey())
                                .label(doc.label())
                                .required(doc.required())
                                .fileName(doc.fileName())
                                .fileSize(doc.fileSize())
                                .storedPath(preservedStoredPath)
                                .uploadedDate(doc.uploadedDate() != null && !doc.uploadedDate().isBlank()
                                        ? LocalDate.parse(doc.uploadedDate())
                                        : null)
                                .build()
                );
            });

            keysToDelete.forEach(b2StorageService::deleteFile);
        }

        CandidateProfileEntity saved = profileRepository.save(profile);
        return ResponseEntity.ok(mapper.toProfileDto(saved, user));
    }

    @PostMapping("/change-password")
    @Transactional
    public ResponseEntity<Map<String, String>> changePassword(
            @RequestBody ChangePasswordRequest req,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if (req.currentPassword() == null || !passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        if (req.newPassword() == null || req.newPassword().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must be at least 6 characters");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);

        mapper.appendAudit(
                user.getName(),
                user.getRole().name(),
                "Updated Account Password",
                user.getEmail(),
                "AUTH",
                "INFO",
                "Candidate updated account password from profile security tab."
        );

        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }

    @PostMapping(value = "/parse-cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CvParseResponse> parseCv(
            @RequestParam("file") MultipartFile file,
            Authentication authentication
    ) {
        userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        return ResponseEntity.ok(cvParserService.parseCv(file));
    }

    @PostMapping(value = "/documents/{docId}/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<CandidateProfileDto> uploadVaultDocument(
            @PathVariable String docId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        CandidateProfileEntity profile = mapper.getOrCreateProfile(user);
        CandidateVaultDocumentEntity targetDoc = findVaultDoc(profile, docId);

        String previousPath = targetDoc.getStoredPath();
        String folder = B2StorageService.vaultFolder(user.getId(), user.getName(), targetDoc.getSlotKey());
        B2StorageService.StoredObjectInfo stored = b2StorageService.uploadFile(folder, file);

        targetDoc.setFileName(stored.originalFilename());
        targetDoc.setFileSize(stored.formattedSize());
        targetDoc.setStoredPath(stored.objectKey());
        targetDoc.setUploadedDate(LocalDate.now());

        CandidateProfileEntity saved = profileRepository.save(profile);
        if (previousPath != null && !previousPath.isBlank() && !previousPath.equals(stored.objectKey())) {
            b2StorageService.deleteFile(previousPath);
        }

        mapper.appendAudit(
                user.getName(),
                user.getRole().name(),
                "Uploaded Vault Document",
                targetDoc.getLabel(),
                "USER_ADMIN",
                "INFO",
                "Uploaded " + stored.originalFilename() + " (" + stored.formattedSize() + ") to Backblaze B2."
        );

        return ResponseEntity.ok(mapper.toProfileDto(saved, user));
    }

    @GetMapping("/documents/{docId}/download")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> downloadVaultDocument(
            @PathVariable String docId,
            @RequestParam(value = "download", defaultValue = "false") boolean download,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        CandidateProfileEntity profile = mapper.getOrCreateProfile(user);
        CandidateVaultDocumentEntity doc = findVaultDoc(profile, docId);

        if (doc.getStoredPath() == null || doc.getStoredPath().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No file has been uploaded for this document slot yet."
            );
        }

        B2StorageService.DownloadedObject obj = b2StorageService.downloadFile(doc.getStoredPath());
        return B2StorageService.buildHttpResponse(
                obj,
                doc.getFileName() != null ? doc.getFileName() : doc.getSlotKey() + ".pdf",
                download
        );
    }

    @DeleteMapping("/documents/{docId}/file")
    @Transactional
    public ResponseEntity<CandidateProfileDto> removeVaultDocumentFile(
            @PathVariable String docId,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        CandidateProfileEntity profile = mapper.getOrCreateProfile(user);
        CandidateVaultDocumentEntity doc = findVaultDoc(profile, docId);

        String previousPath = doc.getStoredPath();
        doc.setFileName(null);
        doc.setFileSize(null);
        doc.setStoredPath(null);
        doc.setUploadedDate(null);

        CandidateProfileEntity saved = profileRepository.save(profile);
        if (previousPath != null && !previousPath.isBlank()) {
            b2StorageService.deleteFile(previousPath);
        }

        return ResponseEntity.ok(mapper.toProfileDto(saved, user));
    }

    private CandidateVaultDocumentEntity findVaultDoc(CandidateProfileEntity profile, String docId) {
        return profile.getDocuments().stream()
                .filter(d -> (d.getId() != null && String.valueOf(d.getId()).equals(docId))
                        || (d.getSlotKey() != null && d.getSlotKey().equalsIgnoreCase(docId)))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vault document slot not found."));
    }

    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<Map<String, String>> uploadAvatar(
            @RequestParam("file") MultipartFile file,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select an image file.");
        }
        if (file.getSize() > 5L * 1024 * 1024) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Profile image must be under 5 MB.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!List.of("image/jpeg", "image/jpg", "image/png", "image/webp").contains(contentType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PNG, JPG, or WEBP images are supported.");
        }

        try {
            String base64 = Base64.getEncoder().encodeToString(file.getBytes());
            String dataUrl = "data:" + contentType + ";base64," + base64;
            user.setAvatarUrl(dataUrl);
            userRepository.save(user);

            mapper.appendAudit(
                    user.getName(),
                    user.getRole().name(),
                    "Updated Profile Picture",
                    user.getEmail(),
                    "USER_ADMIN",
                    "INFO",
                    "Uploaded new profile avatar (" + Math.max(1, file.getSize() / 1024) + " KB)."
            );

            return ResponseEntity.ok(Map.of("avatarUrl", dataUrl));
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read uploaded image.");
        }
    }

    @DeleteMapping("/avatar")
    @Transactional
    public ResponseEntity<Map<String, String>> deleteAvatar(Authentication authentication) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        user.setAvatarUrl(null);
        userRepository.save(user);

        mapper.appendAudit(
                user.getName(),
                user.getRole().name(),
                "Removed Profile Picture",
                user.getEmail(),
                "USER_ADMIN",
                "INFO",
                "Cleared custom profile picture."
        );

        return ResponseEntity.ok(Map.of("message", "Avatar removed"));
    }

    /**
     * Permanently deletes the authenticated applicant's account along with all associated
     * profile details, education/experience, vault documents, applications, saved jobs,
     * support inquiries, personal notifications, and browser push tokens.
     */
    @DeleteMapping("/account")
    @Transactional
    public ResponseEntity<Map<String, Object>> deleteAccount(Authentication authentication) {
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if (user.getRole() != UserRole.APPLICANT) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only applicant accounts can be permanently deleted from the candidate profile."
            );
        }

        String email = user.getEmail();
        String name = user.getName();

        List<ApplicationEntity> userApplications = applicationRepository
                .findDistinctByApplicantUserIdOrCandidateEmailIgnoreCase(user.getId(), email);

        Set<String> b2KeysToDelete = new LinkedHashSet<>();
        for (ApplicationEntity app : userApplications) {
            for (ApplicationDocumentEntity appDoc : app.getDocuments()) {
                if (appDoc.getStoredPath() != null && !appDoc.getStoredPath().isBlank()) {
                    b2KeysToDelete.add(appDoc.getStoredPath());
                }
            }
        }
        profileRepository.findByUserId(user.getId()).ifPresent(profile -> {
            for (CandidateVaultDocumentEntity vaultDoc : profile.getDocuments()) {
                if (vaultDoc.getStoredPath() != null && !vaultDoc.getStoredPath().isBlank()) {
                    b2KeysToDelete.add(vaultDoc.getStoredPath());
                }
            }
        });

        int deletedApplications = userApplications.size();
        if (!userApplications.isEmpty()) {
            applicationRepository.deleteAll(userApplications);
        }

        long deletedSaved = savedVacancyRepository.deleteByUserEmailIgnoreCase(email);
        long deletedTickets = supportTicketRepository.deleteByApplicantEmailIgnoreCase(email);
        long deletedNotifications = notificationRepository.deleteByTargetEmailIgnoreCase(email);
        fcmTokenRepository.deleteByUserEmailIgnoreCase(email);

        profileRepository.findByUserId(user.getId()).ifPresent(profileRepository::delete);

        // Flush child removals before removing the parent user row to satisfy FK constraints.
        entityManager.flush();

        userRepository.delete(user);
        entityManager.flush();

        b2KeysToDelete.forEach(b2StorageService::deleteFile);

        mapper.appendAudit(
                name,
                UserRole.APPLICANT.name(),
                "Permanently Deleted Account",
                email,
                "AUTH",
                "WARNING",
                String.format(
                        "Applicant permanently deleted account (%d application(s), %d saved vacancy(ies), %d support ticket(s), %d notification(s) removed).",
                        deletedApplications,
                        deletedSaved,
                        deletedTickets,
                        deletedNotifications
                )
        );

        eventBroadcaster.publish("HR", null);
        eventBroadcaster.publish("DIRECTOR", null);
        eventBroadcaster.publish("ADMIN", null);

        return ResponseEntity.ok(Map.of(
                "message", "Account and all associated activities permanently deleted.",
                "deletedApplications", deletedApplications,
                "deletedSavedVacancies", deletedSaved,
                "deletedSupportTickets", deletedTickets,
                "deletedNotifications", deletedNotifications
        ));
    }
}
