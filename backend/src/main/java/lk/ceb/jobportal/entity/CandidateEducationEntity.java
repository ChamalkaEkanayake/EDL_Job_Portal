package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "candidate_educations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidateEducationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private CandidateProfileEntity profile;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "institution", nullable = false, length = 200)
    private String institution;

    @Column(name = "field_of_study", length = 180)
    private String fieldOfStudy;

    @Column(name = "completion_year", length = 10)
    private String completionYear;

    @Column(name = "grade_or_class", length = 120)
    private String gradeOrClass;

    @Column(name = "professional_body", length = 150)
    private String professionalBody;
}
