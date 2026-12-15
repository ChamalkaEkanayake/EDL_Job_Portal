package lk.ceb.jobportal.config;

import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

        private final UserRepository userRepository;
        private final PasswordEncoder passwordEncoder;

        @Override
        public void run(String... args) {
                if (userRepository.count() > 0) {
                        return;
                }

                String defaultHash = passwordEncoder.encode("password123");
                LocalDateTime now = LocalDateTime.now();

                userRepository.saveAll(List.of(
                                UserEntity.builder()
                                                .name("Chamalka Ekanayaka")
                                                .email("applicant@edl.lk")
                                                .passwordHash(defaultHash)
                                                .role(UserRole.APPLICANT)
                                                .department("External Candidate")
                                                .status("Active")
                                                .avatarUrl("https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80")
                                                .lastActive(now)
                                                .build(),
                                UserEntity.builder()
                                                .name("Nimali Senanayake")
                                                .email("hr@edl.lk")
                                                .passwordHash(defaultHash)
                                                .role(UserRole.HR)
                                                .department("Human Resources Division")
                                                .status("Active")
                                                .avatarUrl("https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80")
                                                .lastActive(now)
                                                .build(),
                                UserEntity.builder()
                                                .name("Eng. Priyantha Silva")
                                                .email("director@edl.lk")
                                                .passwordHash(defaultHash)
                                                .role(UserRole.DIRECTOR)
                                                .department("Board of Directors")
                                                .status("Active")
                                                .avatarUrl("https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80")
                                                .lastActive(now)
                                                .build(),
                                UserEntity.builder()
                                                .name("Chaminda Rathnayake")
                                                .email("admin@edl.lk")
                                                .passwordHash(defaultHash)
                                                .role(UserRole.ADMIN)
                                                .department("IT & Digital Transformation")
                                                .status("Active")
                                                .avatarUrl("https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80")
                                                .lastActive(now)
                                                .build(),
                                UserEntity.builder()
                                                .name("Suresh Karunaratne")
                                                .email("suresh.k92@yahoo.com")
                                                .passwordHash(defaultHash)
                                                .role(UserRole.APPLICANT)
                                                .department("External Candidate")
                                                .status("Suspended")
                                                .lastActive(now.minusDays(5))
                                                .build()));
        }
}
