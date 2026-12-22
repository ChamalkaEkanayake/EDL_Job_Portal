package lk.ceb.jobportal.service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lk.ceb.jobportal.entity.PortalSettingsEntity;
import lk.ceb.jobportal.repository.PortalSettingsRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Handles private document storage against Backblaze B2 using the AWS S3-compatible SDK.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class B2StorageService {

    public record StoredObjectInfo(
            String objectKey,
            String originalFilename,
            String contentType,
            long sizeBytes,
            String formattedSize
    ) {
    }

    public record DownloadedObject(
            byte[] bytes,
            String contentType,
            long sizeBytes
    ) {
    }

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".pdf", ".jpg", ".jpeg", ".png");

    private final PortalSettingsRepository portalSettingsRepository;

    @Value("${app.storage.b2.enabled:false}")
    private boolean enabled;

    @Value("${app.storage.b2.endpoint:https://s3.eu-central-003.backblazeb2.com}")
    private String endpoint;

    @Value("${app.storage.b2.region:eu-central-003}")
    private String region;

    @Value("${app.storage.b2.bucket:}")
    private String bucket;

    @Value("${app.storage.b2.key-id:}")
    private String keyId;

    @Value("${app.storage.b2.application-key:}")
    private String applicationKey;

    private S3Client s3Client;

    @PostConstruct
    void init() {
        if (!isConfigured()) {
            log.info("Backblaze B2 object storage is not configured; cloud file uploads will remain inactive.");
            return;
        }
        String normalizedEndpoint = endpoint.startsWith("http") ? endpoint.trim() : "https://" + endpoint.trim();
        this.s3Client = S3Client.builder()
                .endpointOverride(URI.create(normalizedEndpoint))
                .region(Region.of(region.trim()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(keyId.trim(), applicationKey.trim())
                ))
                .serviceConfiguration(S3Configuration.builder()
                        .pathStyleAccessEnabled(true)
                        .build())
                .build();
        log.info("Backblaze B2 S3 storage initialized for private bucket '{}' ({}).", bucket, region);
    }

    @PreDestroy
    void shutdown() {
        if (s3Client != null) {
            s3Client.close();
        }
    }

    public boolean isConfigured() {
        return enabled
                && bucket != null && !bucket.isBlank()
                && keyId != null && !keyId.isBlank()
                && applicationKey != null && !applicationKey.isBlank()
                && endpoint != null && !endpoint.isBlank();
    }

    public StoredObjectInfo uploadFile(String folderPrefix, MultipartFile file) {
        ensureReady();
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select a file to upload.");
        }

        int maxMb = portalSettingsRepository.findById(1L)
                .map(PortalSettingsEntity::getMaxUploadSizeMb)
                .orElse(5);
        long maxBytes = Math.max(1L, maxMb) * 1024L * 1024L;
        if (file.getSize() > maxBytes) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "File size exceeds the configured limit of " + maxMb + " MB."
            );
        }

        String originalName = cleanFilename(file.getOriginalFilename());
        String ext = extractExtension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only PDF, JPG, JPEG, or PNG files are supported."
            );
        }

        String contentType = resolveContentType(file.getContentType(), ext);
        String cleanPrefix = folderPrefix == null ? "documents" : folderPrefix.replaceAll("^/+|/+$", "");
        String objectKey = cleanPrefix + "/" + UUID.randomUUID() + "_" + originalName;

        try {
            PutObjectRequest putRequest = PutObjectRequest.builder()
                    .bucket(bucket.trim())
                    .key(objectKey)
                    .contentType(contentType)
                    .contentLength(file.getSize())
                    .build();
            s3Client.putObject(putRequest, RequestBody.fromBytes(file.getBytes()));
            log.info("Uploaded file '{}' ({} bytes) to Backblaze B2 key '{}'.", originalName, file.getSize(), objectKey);
            return new StoredObjectInfo(
                    objectKey,
                    originalName,
                    contentType,
                    file.getSize(),
                    formatFileSize(file.getSize())
            );
        } catch (IOException ex) {
            log.error("Failed reading upload bytes for '{}': {}", originalName, ex.getMessage());
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read uploaded file.");
        } catch (Exception ex) {
            log.error("Backblaze B2 upload failed for '{}': {}", originalName, ex.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to upload file to cloud storage.");
        }
    }

    public DownloadedObject downloadFile(String objectKey) {
        ensureReady();
        if (objectKey == null || objectKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No uploaded file is attached to this document.");
        }

        try {
            GetObjectRequest getRequest = GetObjectRequest.builder()
                    .bucket(bucket.trim())
                    .key(objectKey.trim())
                    .build();
            ResponseBytes<GetObjectResponse> response = s3Client.getObjectAsBytes(getRequest);
            byte[] bytes = response.asByteArray();
            String contentType = response.response().contentType();
            if (contentType == null || contentType.isBlank()) {
                contentType = resolveContentType(null, extractExtension(objectKey));
            }
            return new DownloadedObject(bytes, contentType, bytes.length);
        } catch (NoSuchKeyException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document file was not found in cloud storage.");
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Backblaze B2 download failed for key '{}': {}", objectKey, ex.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to retrieve document from cloud storage.");
        }
    }

    public void deleteFile(String objectKey) {
        if (!isConfigured() || s3Client == null || objectKey == null || objectKey.isBlank()) {
            return;
        }
        try {
            s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(bucket.trim())
                    .key(objectKey.trim())
                    .build());
            log.info("Deleted Backblaze B2 object '{}'.", objectKey);
        } catch (Exception ex) {
            log.warn("Could not delete Backblaze B2 object '{}': {}", objectKey, ex.getMessage());
        }
    }

    public static String formatFileSize(long sizeBytes) {
        if (sizeBytes >= 1024L * 1024L) {
            return String.format(Locale.US, "%.1f MB", sizeBytes / (1024.0 * 1024.0));
        }
        return Math.max(1L, Math.round(sizeBytes / 1024.0)) + " KB";
    }

    public static String resolveContentType(String providedType, String fileNameOrExt) {
        String lowerName = fileNameOrExt == null ? "" : fileNameOrExt.toLowerCase(Locale.ROOT);
        if (lowerName.endsWith(".pdf")) return "application/pdf";
        if (lowerName.endsWith(".png")) return "image/png";
        if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) return "image/jpeg";
        if (providedType != null && !providedType.isBlank()) return providedType;
        return "application/octet-stream";
    }

    public static String userFolderName(Long userId, String fullName) {
        String safeName = (fullName == null ? "" : fullName.trim())
                .replaceAll("\\s+", "_")
                .replaceAll("[^A-Za-z0-9_-]", "_")
                .replaceAll("_+", "_")
                .replaceAll("^_+|_+$", "");
        if (safeName.isBlank()) {
            safeName = "Applicant";
        }
        if (safeName.length() > 50) {
            safeName = safeName.substring(0, 50).replaceAll("_+$", "");
        }
        return safeName + "_ID-" + userId;
    }

    public static String vaultFolder(Long userId, String fullName, String slotKey) {
        String cleanSlot = slotKey == null || slotKey.isBlank() ? "doc" : slotKey.trim().toLowerCase(Locale.ROOT);
        return "vault/" + userFolderName(userId, fullName) + "/" + cleanSlot;
    }

    public static String applicationFolder(Long userId, String fullName) {
        return "applications/" + userFolderName(userId, fullName);
    }

    public static String applicationFolder(Long userId, String fullName, Long appId) {
        return applicationFolder(userId, fullName) + "/app-" + appId;
    }

    public static boolean isOwnedByUser(String objectKey, Long userId) {
        if (objectKey == null || userId == null) return false;
        String trimmed = objectKey.trim();
        return trimmed.matches("^(applications|vault)/([A-Za-z0-9_-]+_ID-" + userId + "|user-" + userId + ")/.*");
    }

    public static boolean isApplicationExclusivePathForUser(String objectKey, Long userId) {
        if (objectKey == null || userId == null) return false;
        String trimmed = objectKey.trim();
        return trimmed.matches("^applications/([A-Za-z0-9_-]+_ID-" + userId + "|user-" + userId + ")/.*");
    }

    public static ResponseEntity<byte[]> buildHttpResponse(
            DownloadedObject obj,
            String filename,
            boolean forceDownload
    ) {
        String safeName = cleanFilename(filename);
        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(obj.contentType());
        } catch (Exception ex) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }
        ContentDisposition disposition = (forceDownload
                ? ContentDisposition.attachment()
                : ContentDisposition.inline())
                .filename(safeName, StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .contentType(mediaType)
                .contentLength(obj.bytes().length)
                .body(obj.bytes());
    }

    private void ensureReady() {
        if (!isConfigured() || s3Client == null) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Cloud document storage (Backblaze B2) is not configured on the server."
            );
        }
    }

    private static String cleanFilename(String raw) {
        String base = (raw == null || raw.isBlank()) ? "document.pdf" : raw.trim();
        int slash = Math.max(base.lastIndexOf('/'), base.lastIndexOf('\\'));
        if (slash >= 0 && slash < base.length() - 1) {
            base = base.substring(slash + 1);
        }
        String sanitized = base.replaceAll("[^A-Za-z0-9._-]", "_");
        return sanitized.isBlank() ? "document.pdf" : sanitized;
    }

    private static String extractExtension(String filename) {
        if (filename == null) return "";
        int dot = filename.lastIndexOf('.');
        return dot >= 0 ? filename.substring(dot).toLowerCase(Locale.ROOT) : "";
    }
}
