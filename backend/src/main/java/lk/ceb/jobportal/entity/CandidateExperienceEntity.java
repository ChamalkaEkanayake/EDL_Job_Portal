package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "candidate_experiences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidateExperienceEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private CandidateProfileEntity profile;

    @Column(name = "role", nullable = false, length = 150)
    private String role;

    @Column(name = "organization", nullable = false, length = 200)
    private String organization;

    @Column(name = "start_date", nullable = false, length = 20)
    private String startDate;

    @Column(name = "end_date", length = 20)
    private String endDate;

    @Column(name = "currently_working", nullable = false)
    private Boolean currentlyWorking;

    @Column(name = "responsibilities", columnDefinition = "TEXT")
    private String responsibilities;
}
