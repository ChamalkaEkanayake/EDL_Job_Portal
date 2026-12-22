package lk.ceb.jobportal.service;

import lk.ceb.jobportal.entity.PortalSettingsEntity;
import lk.ceb.jobportal.repository.PortalSettingsRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Proxy;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class B2StorageServiceTest {

    private B2StorageService createService(int maxUploadMb) {
        PortalSettingsRepository repo = (PortalSettingsRepository) Proxy.newProxyInstance(
                PortalSettingsRepository.class.getClassLoader(),
                new Class<?>[]{PortalSettingsRepository.class},
                (proxy, method, args) -> {
                    if ("findById".equals(method.getName())) {
                        return Optional.of(PortalSettingsEntity.builder()
                                .id(1L)
                                .maxUploadSizeMb(maxUploadMb)
                                .build());
                    }
                    return null;
                }
        );

        B2StorageService service = new B2StorageService(repo);
        ReflectionTestUtils.setField(service, "enabled", true);
        ReflectionTestUtils.setField(service, "endpoint", "https://s3.eu-central-003.backblazeb2.com");
        ReflectionTestUtils.setField(service, "region", "eu-central-003");
        ReflectionTestUtils.setField(service, "bucket", "edl-job-portal-docs-2026");
        ReflectionTestUtils.setField(service, "keyId", "test-key-id");
        ReflectionTestUtils.setField(service, "applicationKey", "test-app-key");
        service.init();
        return service;
    }

    @Test
    void validatesEmptyOversizedAndDisallowedExtensions() {
        B2StorageService service = createService(2);

        MockMultipartFile empty = new MockMultipartFile("file", "cv.pdf", "application/pdf", new byte[0]);
        assertThatThrownBy(() -> service.uploadFile("vault/user-1", empty))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));

        MockMultipartFile script = new MockMultipartFile("file", "bad.exe", "application/octet-stream", new byte[]{1, 2, 3});
        assertThatThrownBy(() -> service.uploadFile("vault/user-1", script))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));

        byte[] threeMb = new byte[3 * 1024 * 1024];
        MockMultipartFile huge = new MockMultipartFile("file", "huge.pdf", "application/pdf", threeMb);
        assertThatThrownBy(() -> service.uploadFile("vault/user-1", huge))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.PAYLOAD_TOO_LARGE));
    }

    @Test
    void buildsInlineAndAttachmentResponsesWithProperMediaType() {
        B2StorageService.DownloadedObject pdfObj =
                new B2StorageService.DownloadedObject(new byte[]{1, 2, 3}, "application/pdf", 3L);

        ResponseEntity<byte[]> inlineRes = B2StorageService.buildHttpResponse(pdfObj, "Candidate CV.pdf", false);
        assertThat(inlineRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(inlineRes.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION)).contains("inline");
        assertThat(inlineRes.getHeaders().getContentType().toString()).isEqualTo("application/pdf");

        ResponseEntity<byte[]> attachmentRes = B2StorageService.buildHttpResponse(pdfObj, "Candidate CV.pdf", true);
        assertThat(attachmentRes.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION)).contains("attachment");
        assertThat(B2StorageService.formatFileSize(1536)).isEqualTo("2 KB");
        assertThat(B2StorageService.formatFileSize(2 * 1024 * 1024)).isEqualTo("2.0 MB");
    }

    @Test
    void buildsUniqueNamedUserFoldersAndValidatesOwnership() {
        assertThat(B2StorageService.vaultFolder(10L, "Chamalka Ekanayake", "CV"))
                .isEqualTo("vault/Chamalka_Ekanayake_ID-10/cv");
        assertThat(B2StorageService.applicationFolder(10L, "Chamalka Ekanayake", 25L))
                .isEqualTo("applications/Chamalka_Ekanayake_ID-10/app-25");

        assertThat(B2StorageService.isOwnedByUser("vault/Chamalka_Ekanayake_ID-10/cv/a.pdf", 10L)).isTrue();
        assertThat(B2StorageService.isOwnedByUser("vault/user-10/cv/a.pdf", 10L)).isTrue();
        assertThat(B2StorageService.isOwnedByUser("vault/Chamalka_Ekanayake_ID-10/cv/a.pdf", 1L)).isFalse();
        assertThat(B2StorageService.isApplicationExclusivePathForUser("applications/Chamalka_Ekanayake_ID-10/app-25/f.pdf", 10L)).isTrue();
        assertThat(B2StorageService.isApplicationExclusivePathForUser("vault/Chamalka_Ekanayake_ID-10/cv/f.pdf", 10L)).isFalse();
    }
}
