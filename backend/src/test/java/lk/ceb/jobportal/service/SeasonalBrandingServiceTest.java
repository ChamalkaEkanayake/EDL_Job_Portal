package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.SeasonalBrandingDtos.*;
import lk.ceb.jobportal.entity.SeasonalBrandPreset;
import lk.ceb.jobportal.entity.SeasonalBrandingConfigEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.SeasonalBrandingRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SeasonalBrandingServiceTest {

    private SeasonalBrandingRepository inMemoryRepo(AtomicReference<SeasonalBrandingConfigEntity> store) {
        return (SeasonalBrandingRepository) Proxy.newProxyInstance(
                SeasonalBrandingRepository.class.getClassLoader(),
                new Class<?>[]{SeasonalBrandingRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "findById" -> Optional.ofNullable(store.get());
                    case "save" -> {
                        SeasonalBrandingConfigEntity entity = (SeasonalBrandingConfigEntity) args[0];
                        store.set(entity);
                        yield entity;
                    }
                    default -> null;
                }
        );
    }

    private SeasonalBrandingService createService(
            AtomicReference<SeasonalBrandingConfigEntity> store,
            List<SeasonalBrandingResponse> broadcasts
    ) {
        SeasonalBrandingRepository repo = inMemoryRepo(store);
        SeasonalBrandingEventService eventService = new SeasonalBrandingEventService(repo) {
            @Override
            public void broadcast(SeasonalBrandingResponse response) {
                broadcasts.add(response);
            }
        };
        PortalMapperService mapper = new PortalMapperService(null, null, null, null, null, null) {
            @Override
            public void appendAudit(
                    String actorName,
                    String actorRole,
                    String action,
                    String target,
                    String category,
                    String severity,
                    String details
            ) {
                // no-op for unit test
            }
        };
        return new SeasonalBrandingService(repo, eventService, mapper);
    }

    @Test
    void updatesPersistsBroadcastsAndResetsBranding() {
        AtomicReference<SeasonalBrandingConfigEntity> store = new AtomicReference<>();
        List<SeasonalBrandingResponse> broadcasts = new ArrayList<>();
        SeasonalBrandingService service = createService(store, broadcasts);

        UserEntity admin = UserEntity.builder()
                .id(1L)
                .name("System Admin")
                .email("admin@edl.lk")
                .role(UserRole.ADMIN)
                .build();

        AdminSeasonalBrandingResponse updated = service.updateBranding(
                new SeasonalBrandingUpdateRequest("CHRISTMAS", true, true, true, "  <Season's Greetings>  "),
                admin
        );

        assertThat(updated.activePreset()).isEqualTo("CHRISTMAS");
        assertThat(updated.logoOrnamentEnabled()).isTrue();
        assertThat(updated.chatbotOrnamentEnabled()).isTrue();
        assertThat(updated.customGreeting()).isEqualTo("Season's Greetings");
        assertThat(updated.updatedByName()).isEqualTo("System Admin");
        assertThat(store.get().getActivePreset()).isEqualTo(SeasonalBrandPreset.CHRISTMAS);
        assertThat(broadcasts).hasSize(1);
        assertThat(broadcasts.get(0).activePreset()).isEqualTo("CHRISTMAS");

        AdminSeasonalBrandingResponse monsoon = service.updateBranding(
                new SeasonalBrandingUpdateRequest("MONSOON", true, true, true, ""),
                admin
        );
        assertThat(monsoon.activePreset()).isEqualTo("MONSOON");

        AdminSeasonalBrandingResponse reset = service.resetToDefault(admin);
        assertThat(reset.activePreset()).isEqualTo("DEFAULT");
        assertThat(reset.customGreeting()).isEmpty();
        assertThat(broadcasts).hasSize(3);
    }

    @Test
    void rejectsUnknownBrandingPreset() {
        AtomicReference<SeasonalBrandingConfigEntity> store = new AtomicReference<>();
        SeasonalBrandingService service = createService(store, new ArrayList<>());
        UserEntity admin = UserEntity.builder().id(1L).name("Admin").role(UserRole.ADMIN).build();

        assertThatThrownBy(() -> service.updateBranding(
                new SeasonalBrandingUpdateRequest("UNKNOWN_PRESET", null, null, null, null),
                admin
        )).isInstanceOf(ResponseStatusException.class);
    }
}
