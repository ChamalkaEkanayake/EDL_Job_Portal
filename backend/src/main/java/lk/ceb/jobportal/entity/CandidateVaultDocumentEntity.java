package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "candidate_vault_documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidateVaultDocumentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private CandidateProfileEntity profile;

    @Column(name = "slot_key", nullable = false, length = 40)
    private String slotKey;

    @Column(name = "label", nullable = false, length = 150)
    private String label;

    @Column(name = "required", nullable = false)
    private Boolean required;

    @Column(name = "file_name", length = 255)
    private String fileName;

    @Column(name = "stored_path", length = 500)
    private String storedPath;

    @Column(name = "file_size", length = 40)
    private String fileSize;

    @Column(name = "uploaded_date")
    private LocalDate uploadedDate;
}
