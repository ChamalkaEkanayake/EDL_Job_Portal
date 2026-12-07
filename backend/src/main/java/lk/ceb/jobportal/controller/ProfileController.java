package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.PortalDtos.CandidateProfileDto;
import lk.ceb.jobportal.dto.PortalDtos.ChangePasswordRequest;
import lk.ceb.jobportal.entity.*;
import lk.ceb.jobportal.repository.CandidateProfileRepository;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.service.PortalMapperService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final UserRepository userRepository;
    private final CandidateProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final PortalMapperService mapper;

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
            profile.getDocuments().clear();
            dto.documents().forEach(doc -> profile.getDocuments().add(
                    CandidateVaultDocumentEntity.builder()
                            .profile(profile)
                            .slotKey(doc.slotKey())
                            .label(doc.label())
                            .required(doc.required())
                            .fileName(doc.fileName())
                            .fileSize(doc.fileSize())
                            .uploadedDate(doc.uploadedDate() != null && !doc.uploadedDate().isBlank()
                                    ? LocalDate.parse(doc.uploadedDate())
                                    : null)
                            .build()
            ));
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
}
