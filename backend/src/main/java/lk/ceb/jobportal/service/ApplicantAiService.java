package lk.ceb.jobportal.service;

import com.fasterxml.jackson.databind.JsonNode;
import lk.ceb.jobportal.dto.AiDtos.*;
import lk.ceb.jobportal.entity.*;
import lk.ceb.jobportal.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

/**
 * Provides Gemini-powered AI assistance scoped exclusively to authenticated Job Applicants.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ApplicantAiService {

    private static final String GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
    private static final int MAX_HISTORY_TURNS = 8;

    private final UserRepository userRepository;
    private final VacancyRepository vacancyRepository;
    private final ApplicationRepository applicationRepository;
    private final PortalSettingsRepository portalSettingsRepository;
    private final PortalMapperService mapper;

    @Value("${app.ai.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${app.ai.gemini.model:gemini-3.5-flash-lite}")
    private String geminiModel;

    private final RestClient restClient = RestClient.builder().build();

    /** Returns whether a Gemini API key is configured and which model will be used. */
    public AiStatusResponse getStatus(String userEmail) {
        requireApplicant(userEmail);
        return new AiStatusResponse(isConfigured(), resolveModel());
    }

    /**
     * Builds live applicant/vacancy context from PostgreSQL and calls the Gemini API
     * to generate a concise, localized reply.
     */
    @Transactional(readOnly = true)
    public AiChatResponse chat(AiChatRequest request, String userEmail) {
        UserEntity applicant = requireApplicant(userEmail);
        String lang = normalizeLanguage(request.language());
        List<VacancyEntity> openVacancies = vacancyRepository.findByStatusOrderByClosingDateAsc("PUBLISHED");
        List<ApplicationEntity> myApps =
                applicationRepository.findByCandidateEmailIgnoreCaseOrderByAppliedDateDescIdDesc(applicant.getEmail());

        List<SuggestedLink> links = inferSuggestedLinks(request.message(), myApps, openVacancies);

        if (!isConfigured()) {
            return new AiChatResponse(
                    buildUnconfiguredFallback(lang, openVacancies, myApps),
                    false,
                    resolveModel(),
                    links
            );
        }

        boolean isFirstTurn = request.history() == null
                || request.history().stream().noneMatch(t -> t != null && t.text() != null && !t.text().isBlank());
        String systemPrompt = buildSystemPrompt(applicant, lang, isFirstTurn, openVacancies, myApps);
        List<Map<String, Object>> contents = buildContents(request.history(), request.message());

        Map<String, Object> payload = Map.of(
                "system_instruction", Map.of(
                        "parts", List.of(Map.of("text", systemPrompt))
                ),
                "contents", contents,
                "generationConfig", Map.of(
                        "temperature", 0.55,
                        "maxOutputTokens", 700
                )
        );

        String endpoint = GEMINI_BASE_URL + "/" + resolveModel() + ":generateContent";
        try {
            JsonNode response = restClient.post()
                    .uri(endpoint)
                    .header("x-goog-api-key", geminiApiKey.trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);

            String replyText = sanitizeReply(extractReplyText(response));
            if (replyText == null || replyText.isBlank()) {
                replyText = buildTechnicalFallback(lang);
            }
            return new AiChatResponse(replyText.trim(), true, resolveModel(), links);
        } catch (RestClientResponseException ex) {
            log.warn("Gemini API returned HTTP {} while serving applicant {}", ex.getStatusCode().value(), applicant.getEmail());
            if (ex.getStatusCode().value() == 401 || ex.getStatusCode().value() == 403) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Gemini API key was rejected. Please verify app.ai.gemini.api-key in application-local.yml."
                );
            }
            if (ex.getStatusCode().value() == 429) {
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "AI Assistant rate limit reached. Please wait a few seconds and try again."
                );
            }
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to get a response from Gemini right now. Please try again shortly."
            );
        } catch (Exception ex) {
            log.warn("Gemini API call failed for applicant {}: {}", applicant.getEmail(), ex.getMessage());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI Assistant is temporarily unreachable. Please check internet access or try again."
            );
        }
    }

    /** Ensures the authenticated caller exists and holds the APPLICANT role. */
    private UserEntity requireApplicant(String email) {
        UserEntity user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        if (user.getRole() != UserRole.APPLICANT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "AI Assistant is currently enabled for Job Applicants only.");
        }
        return user;
    }

    private boolean isConfigured() {
        return geminiApiKey != null && !geminiApiKey.trim().isEmpty();
    }

    private String resolveModel() {
        return (geminiModel != null && !geminiModel.isBlank()) ? geminiModel.trim() : "gemini-3.5-flash-lite";
    }

    private String normalizeLanguage(String language) {
        if (language == null) return "en";
        String lower = language.trim().toLowerCase();
        if (lower.startsWith("si")) return "si";
        if (lower.startsWith("ta")) return "ta";
        return "en";
    }

    /** Builds the Gemini system instruction with live portal settings, profile, vacancies, and applications. */
    private String buildSystemPrompt(
            UserEntity applicant,
            String lang,
            boolean isFirstTurn,
            List<VacancyEntity> openVacancies,
            List<ApplicationEntity> myApps
    ) {
        PortalSettingsEntity settings = portalSettingsRepository.findById(1L).orElse(null);
        CandidateProfileEntity profile = mapper.getOrCreateProfile(applicant);

        String firstName = applicant.getName() != null && !applicant.getName().isBlank()
                ? applicant.getName().trim().split("\\s+")[0]
                : "Applicant";

        String greetingInstruction = isFirstTurn
                ? "Greeting rule: This is the FIRST user message in this chat. Greet them warmly using their first name (" + firstName + "), respond naturally if they said Hi/Hello/Good morning/Kohomada, and smoothly offer help."
                : "Greeting rule: This is a FOLLOW-UP message. If the user is asking a portal/job question, go straight to a warm, helpful answer without repeating Hello + name. However, if the user explicitly greets you, asks how you are, says thanks, or says goodbye, ALWAYS reply warmly and naturally!";

        String langInstruction = switch (lang) {
            case "si" -> "The user's portal language is Sinhala (si). Reply clearly in natural, friendly Sinhala (keeping official job codes in plain text where helpful), unless they write in English or Tamil.";
            case "ta" -> "The user's portal language is Tamil (ta). Reply clearly in natural, friendly Tamil (keeping official job codes in plain text where helpful), unless they write in English or Sinhala.";
            default -> "The user's portal language is English (en). Always match the user's language naturally if they write in Sinhala, Singlish (e.g. 'kohomada', 'hi machan', 'mage status balanna'), or Tamil.";
        };

        StringBuilder sb = new StringBuilder();
        sb.append("You are EDL Ai Assist — a warm, friendly, and helpful virtual recruitment assistant for Job Applicants on the EDL (CEB) Job Portal.\n")
                .append(langInstruction).append("\n")
                .append(greetingInstruction).append("\n")
                .append("Conversation & Accuracy Rules:\n")
                .append("- Be genuinely friendly, polite, and easy to talk to. Respond naturally to greetings ('hi', 'hello', 'good morning', 'kohomada', 'ayubowan', 'vanakkam'), small talk ('how are you?', 'who are you?'), thanks ('thank you', 'ela', 'hari'), and farewells ('bye').\n")
                .append("- For factual portal details (vacancies, job codes, closing dates, application statuses, exam/interview details, document vault, upload limits), use ONLY the live portal data below and never invent facts.\n")
                .append("- If someone asks something off-topic (unrelated to EDL, jobs, or recruitment), respond politely with a brief friendly remark and guide them back to how you can help on the portal.\n")
                .append("- Mention Helpdesk (1987) and that EDL never charges application fees only when relevant.\n")
                .append("- NEVER use Markdown heading hashes (#, ##, ###), horizontal divider lines (---), code blocks (```), or backticks (`).\n")
                .append("- Keep replies concise, clean, and readable in a compact chat window using short **Bold Titles:** and bullet dots (• ) or numbered lists when listing items.\n\n");

        sb.append("=== PORTAL RULES & SETTINGS ===\n");
        if (settings != null) {
            sb.append("- Recruitment Cycle: ").append(settings.getRecruitmentCycle()).append("\n")
                    .append("- Max Upload Size: ").append(settings.getMaxUploadSizeMb()).append(" MB\n")
                    .append("- Allowed File Types: ").append(settings.getAllowedFileTypes()).append("\n")
                    .append("- JP Certification Notice Required: ").append(settings.getRequireJpCertificationNotice()).append("\n");
            if (settings.getAnnouncementBanner() != null && !settings.getAnnouncementBanner().isBlank()) {
                sb.append("- Announcement: ").append(settings.getAnnouncementBanner()).append("\n");
            }
        } else {
            sb.append("- Max Upload Size: 5 MB (PDF_ONLY)\n");
        }

        sb.append("\n=== SIGNED-IN APPLICANT PROFILE ===\n")
                .append("- Name: ").append(applicant.getName()).append("\n")
                .append("- NIC: ").append(safe(profile.getNic(), "Not set")).append("\n")
                .append("- Phone: ").append(safe(profile.getPhone(), "Not set")).append("\n")
                .append("- District: ").append(safe(profile.getDistrict(), "Not set")).append("\n")
                .append("- Education entries: ").append(profile.getEducations().size()).append("\n")
                .append("- Work experience entries: ").append(profile.getExperiences().size()).append("\n")
                .append("- Document Vault slots:\n");
        for (CandidateVaultDocumentEntity doc : profile.getDocuments()) {
            boolean uploaded = doc.getFileName() != null && !doc.getFileName().isBlank();
            sb.append("  * ").append(doc.getLabel())
                    .append(Boolean.TRUE.equals(doc.getRequired()) ? " [Required]" : " [Optional]")
                    .append(": ").append(uploaded ? "Uploaded (" + doc.getFileName() + ")" : "Missing")
                    .append("\n");
        }

        sb.append("\n=== OPEN PUBLISHED VACANCIES (").append(openVacancies.size()).append(") ===\n");
        if (openVacancies.isEmpty()) {
            sb.append("No published vacancies are currently open.\n");
        } else {
            for (VacancyEntity v : openVacancies) {
                sb.append("- [").append(v.getJobCode()).append("] ").append(v.getTitle())
                        .append(" | Dept: ").append(v.getDepartment())
                        .append(" | Location: ").append(v.getLocation())
                        .append(" | Type: ").append(v.getEmploymentType())
                        .append(" | Positions: ").append(v.getVacanciesCount())
                        .append(" | Closing: ").append(v.getClosingDate())
                        .append(" | Qualifications: ").append(compact(v.getQualifications()))
                        .append("\n");
            }
        }

        sb.append("\n=== APPLICANT'S SUBMITTED APPLICATIONS (").append(myApps.size()).append(") ===\n");
        if (myApps.isEmpty()) {
            sb.append("This applicant has not submitted any applications yet.\n");
        } else {
            for (ApplicationEntity a : myApps) {
                String jobTitle = a.getVacancy() != null ? a.getVacancy().getTitle() : "Unknown Role";
                String jobCode = a.getVacancy() != null ? a.getVacancy().getJobCode() : "";
                sb.append("- Ref: ").append(a.getReferenceNo())
                        .append(" | Role: ").append(jobTitle).append(" (").append(jobCode).append(")")
                        .append(" | Status: ").append(a.getStatus())
                        .append(" | Applied: ").append(a.getAppliedDate());
                if (a.getStatusRemark() != null && !a.getStatusRemark().isBlank()) {
                    sb.append(" | Remark: ").append(compact(a.getStatusRemark()));
                }
                if (a.getRequestedDocLabel() != null && !a.getRequestedDocLabel().isBlank()) {
                    sb.append(" | Requested Doc: ").append(a.getRequestedDocLabel());
                }
                if (a.getCallLetterDate() != null && !a.getCallLetterDate().isBlank()) {
                    sb.append(" | Call Letter: ").append(safe(a.getCallLetterType(), "Exam/Interview"))
                            .append(" on ").append(a.getCallLetterDate())
                            .append(" at ").append(safe(a.getCallLetterTime(), ""))
                            .append(", Venue: ").append(safe(a.getCallLetterVenue(), ""));
                }
                sb.append("\n");
            }
        }

        return sb.toString();
    }

    /** Converts recent chat turns and the latest user message into Gemini's contents array. */
    private List<Map<String, Object>> buildContents(List<ChatTurn> history, String latestMessage) {
        List<Map<String, Object>> contents = new ArrayList<>();
        if (history != null && !history.isEmpty()) {
            int start = Math.max(0, history.size() - MAX_HISTORY_TURNS);
            for (int i = start; i < history.size(); i++) {
                ChatTurn turn = history.get(i);
                if (turn == null || turn.text() == null || turn.text().isBlank()) continue;
                String geminiRole = "assistant".equalsIgnoreCase(turn.role()) || "model".equalsIgnoreCase(turn.role())
                        ? "model"
                        : "user";
                contents.add(Map.of(
                        "role", geminiRole,
                        "parts", List.of(Map.of("text", turn.text().trim()))
                ));
            }
        }
        contents.add(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", latestMessage.trim()))
        ));
        return contents;
    }

    /** Extracts concatenated text parts from the first Gemini candidate response. */
    private String extractReplyText(JsonNode response) {
        if (response == null) return null;
        JsonNode candidates = response.path("candidates");
        if (!candidates.isArray() || candidates.isEmpty()) return null;
        JsonNode parts = candidates.get(0).path("content").path("parts");
        if (!parts.isArray() || parts.isEmpty()) return null;
        StringBuilder out = new StringBuilder();
        for (JsonNode part : parts) {
            String t = part.path("text").asText("");
            if (!t.isBlank()) {
                if (!out.isEmpty()) out.append("\n");
                out.append(t);
            }
        }
        return out.toString();
    }

    /** Suggests relevant applicant portal routes based on keywords in the user's message. */
    private List<SuggestedLink> inferSuggestedLinks(
            String message,
            List<ApplicationEntity> myApps,
            List<VacancyEntity> openVacancies
    ) {
        String lower = message != null ? message.trim().toLowerCase() : "";
        if (lower.matches("^(thanks|thank you|thx|ty|bye|goodbye|see ya|ok|okay|got it|ela|hari|bohoma sthuthi|nandri)[!.]*$")) {
            return Collections.emptyList();
        }
        List<SuggestedLink> links = new ArrayList<>();
        if (lower.contains("vacanc") || lower.contains("job") || lower.contains("apply") || lower.contains("open")
                || lower.contains("රැකියා") || lower.contains("வேலை")) {
            links.add(new SuggestedLink("Explore Vacancies (" + openVacancies.size() + ")", "/applicant/vacancies"));
        }
        if (lower.contains("status") || lower.contains("app") || lower.contains("call") || lower.contains("interview") || lower.contains("exam")
                || lower.contains("අයදුම්") || lower.contains("තත්ත්ව") || lower.contains("விண்ணப்ப")) {
            links.add(new SuggestedLink("My Applications (" + myApps.size() + ")", "/applicant/applications"));
        }
        if (lower.contains("doc") || lower.contains("cv") || lower.contains("nic") || lower.contains("profile") || lower.contains("upload")
                || lower.contains("ලේඛන") || lower.contains("ප්‍රොෆයිල්") || lower.contains("ஆவண")) {
            links.add(new SuggestedLink("Candidate Profile & Vault", "/applicant/profile"));
        }
        if (lower.contains("help") || lower.contains("support") || lower.contains("ticket") || lower.contains("issue")
                || lower.contains("උදව්") || lower.contains("සහාය") || lower.contains("உதவி")) {
            links.add(new SuggestedLink("Candidate Support", "/applicant/support"));
        }
        return links;
    }

    private String buildUnconfiguredFallback(
            String lang,
            List<VacancyEntity> openVacancies,
            List<ApplicationEntity> myApps
    ) {
        if ("si".equals(lang)) {
            return "Gemini AI API key එක තාම `backend/src/main/resources/application-local.yml` එකේ add කරලා නැහැ.\n\n"
                    + "හැබැයි දැනට live portal data අනුව:\n"
                    + "• Open Vacancies: " + openVacancies.size() + "\n"
                    + "• ඔයාගේ Applications: " + myApps.size() + "\n\n"
                    + "Google AI Studio වලින් key එක අරගෙන `app.ai.gemini.api-key` දාලා backend restart කළාම full AI answers වැඩ කරයි.";
        }
        if ("ta".equals(lang)) {
            return "Gemini AI API key இன்னும் `backend/src/main/resources/application-local.yml` இல் சேர்க்கப்படவில்லை.\n\n"
                    + "• திறந்த வேலைவாய்ப்புகள்: " + openVacancies.size() + "\n"
                    + "• உங்கள் விண்ணப்பங்கள்: " + myApps.size();
        }
        return "The Gemini API key has not been configured in `backend/src/main/resources/application-local.yml` yet.\n\n"
                + "Live snapshot from your portal:\n"
                + "• Open Published Vacancies: " + openVacancies.size() + "\n"
                + "• Your Submitted Applications: " + myApps.size() + "\n\n"
                + "Add `app.ai.gemini.api-key` in `application-local.yml` and restart the backend to enable live AI replies.";
    }

    private String buildTechnicalFallback(String lang) {
        if ("si".equals(lang)) {
            return "සමාවෙන්න, මේ මොහොතේ AI පිළිතුර ලබාගන්න බැරි වුණා. කරුණාකර මද වේලාවකින් නැවත උත්සාහ කරන්න.";
        }
        return "Sorry, I couldn't generate a response just now. Please try asking again in a moment.";
    }

    private String safe(String val, String fallback) {
        return (val != null && !val.isBlank()) ? val.trim() : fallback;
    }

    private String compact(String val) {
        if (val == null) return "";
        return val.replaceAll("\\s+", " ").trim();
    }

    /** Strips raw Markdown headings, dividers, and backticks so replies render cleanly in the chat UI. */
    private String sanitizeReply(String raw) {
        if (raw == null) return null;
        String[] lines = raw.replace("\r\n", "\n").split("\n");
        StringBuilder cleaned = new StringBuilder();
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.matches("^[-*_]{3,}$") || trimmed.startsWith("```")) {
                continue;
            }
            // Strip markdown heading hashes (#, ##, ###) cleanly
            String normalized = line.replaceAll("^\\s*#{1,6}\\s*", "");
            // Convert raw markdown list prefixes (* or -) into clean bullet dots
            normalized = normalized.replaceAll("^\\s*[\\-*]\\s+", "• ");
            // Remove inline backticks
            normalized = normalized.replace("`", "");
            if (!cleaned.isEmpty()) {
                cleaned.append("\n");
            }
            cleaned.append(normalized);
        }
        return cleaned.toString().replaceAll("\\n{3,}", "\n\n").trim();
    }
}
