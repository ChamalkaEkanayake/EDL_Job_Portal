package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "application_documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApplicationDocumentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id", nullable = false)
    private ApplicationEntity application;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "doc_type", nullable = false, length = 60)
    private String docType;

    @Column(name = "status", nullable = false, length = 30)
    private String status;

    @Column(name = "file_size", length = 40)
    private String fileSize;

    @Column(name = "stored_path", length = 500)
    private String storedPath;
}
