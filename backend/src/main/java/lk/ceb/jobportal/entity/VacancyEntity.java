package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "job_vacancies")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VacancyEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "job_code", nullable = false, unique = true, length = 40)
    private String jobCode;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "department", nullable = false, length = 150)
    private String department;

    @Column(name = "location", nullable = false, length = 180)
    private String location;

    @Column(name = "employment_type", nullable = false, length = 40)
    private String employmentType;

    @Column(name = "vacancies_count", nullable = false)
    private Integer vacanciesCount;

    @Column(name = "closing_date", nullable = false)
    private LocalDate closingDate;

    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "qualifications", nullable = false, columnDefinition = "TEXT")
    private String qualifications;

    @Column(name = "requirements", nullable = false, columnDefinition = "TEXT")
    private String requirements;

    @Column(name = "status", nullable = false, length = 20)
    private String status;

    @Column(name = "created_at", nullable = false)
    private LocalDate createdAt;

    @Column(name = "exam_threshold", nullable = false)
    private Integer examThreshold;

    @Column(name = "selection_mode", nullable = false, length = 20)
    private String selectionMode;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDate.now();
        }
        if (vacanciesCount == null) {
            vacanciesCount = 1;
        }
        if (status == null) {
            status = "DRAFT";
        }
        if (examThreshold == null || examThreshold < 1) {
            examThreshold = 50;
        }
        if (selectionMode == null || selectionMode.isBlank()) {
            selectionMode = "AUTO";
        }
    }
}
