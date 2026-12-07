package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "applications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApplicationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "reference_no", nullable = false, unique = true, length = 40)
    private String referenceNo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vacancy_id", nullable = false)
    private VacancyEntity vacancy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "applicant_user_id")
    private UserEntity applicantUser;

    @Column(name = "candidate_name", nullable = false, length = 150)
    private String candidateName;

    @Column(name = "candidate_nic", nullable = false, length = 30)
    private String candidateNic;

    @Column(name = "candidate_email", nullable = false, length = 150)
    private String candidateEmail;

    @Column(name = "candidate_phone", length = 40)
    private String candidatePhone;

    @Column(name = "age")
    private Integer age;

    @Column(name = "gender", length = 20)
    private String gender;

    @Column(name = "district", length = 80)
    private String district;

    @Column(name = "education_summary", columnDefinition = "TEXT")
    private String educationSummary;

    @Column(name = "experience_years", nullable = false)
    private Integer experienceYears;

    @Column(name = "status", nullable = false, length = 50)
    private String status;

    @Column(name = "status_remark", columnDefinition = "TEXT")
    private String statusRemark;

    @Column(name = "ineligible_reason", columnDefinition = "TEXT")
    private String ineligibleReason;

    @Column(name = "requested_doc_label", length = 200)
    private String requestedDocLabel;

    @Column(name = "requested_info_note", columnDefinition = "TEXT")
    private String requestedInfoNote;

    @Column(name = "exam_marks")
    private Integer examMarks;

    @Column(name = "interview_marks")
    private Integer interviewMarks;

    @Column(name = "merit_rank")
    private Integer meritRank;

    @Column(name = "hr_remarks", columnDefinition = "TEXT")
    private String hrRemarks;

    @Column(name = "board_remarks", columnDefinition = "TEXT")
    private String boardRemarks;

    @Column(name = "call_letter_type", length = 150)
    private String callLetterType;

    @Column(name = "call_letter_date", length = 40)
    private String callLetterDate;

    @Column(name = "call_letter_time", length = 60)
    private String callLetterTime;

    @Column(name = "call_letter_venue", length = 250)
    private String callLetterVenue;

    @Column(name = "call_letter_index", length = 60)
    private String callLetterIndex;

    @Column(name = "call_letter_instructions", columnDefinition = "TEXT")
    private String callLetterInstructions;

    @Column(name = "applied_date", nullable = false)
    private LocalDate appliedDate;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Builder.Default
    @OneToMany(mappedBy = "application", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<ApplicationDocumentEntity> documents = new ArrayList<>();

    @Builder.Default
    @OneToMany(mappedBy = "application", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<ApplicationTimelineEntity> timeline = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        if (appliedDate == null) {
            appliedDate = LocalDate.now();
        }
        updatedAt = LocalDateTime.now();
        if (experienceYears == null) {
            experienceYears = 0;
        }
        if (status == null) {
            status = "Submitted";
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
