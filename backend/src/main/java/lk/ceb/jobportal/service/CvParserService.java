package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.PortalDtos.CvParseResponse;
import lk.ceb.jobportal.dto.PortalDtos.EducationDto;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class CvParserService {

    private static final Pattern EDU_SECTION_START = Pattern.compile(
            "^(?:educational\\s+qualifications?|academic\\s+(?:qualifications?|background)|education(?:\\s*&\\s*qualifications?)?|qualifications?|professional\\s+qualifications?|certifications?)\\s*:?$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern NON_EDU_SECTION_START = Pattern.compile(
            "^(?:work\\s+experience|professional\\s+experience|employment(?:\\s+history)?|experience|career\\s+summary|technical\\s+skills|skills|key\\s+skills|projects|referees?|references|declaration|achievements?|awards?|languages?|personal\\s+(?:details|information|profile)|hobbies|interests|extracurricular)\\s*:?$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern QUALIFICATION_KEYWORDS = Pattern.compile(
            "\\b(?:B\\.?Sc\\.?|B\\.?Eng\\.?|B\\.?Tech\\.?|B\\.?A\\.?|B\\.?Com\\.?|B\\.?B\\.?A\\.?|Bachelor(?:'s)?|M\\.?Sc\\.?|M\\.?Eng\\.?|M\\.?B\\.?A\\.?|Master(?:'s)?|Ph\\.?D\\.?|HNDE|HND|NDT|NVQ|BIT|BCS|ACCA|CIMA|AAT|IESL|IIESL|Higher\\s+National\\s+Diploma|National\\s+Diploma|Postgraduate\\s+Diploma|Diploma|Certificate|G\\.?C\\.?E\\.?\\s*[AO]/L|A/L|O/L|Chartered|Associate\\s+Member)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern INSTITUTION_KEYWORDS = Pattern.compile(
            "\\b(?:University|Institute|Institution|College|Campus|SLIIT|NSBM|NIBM|SLIATE|ATI|OUSL|Open\\s+University|Moratuwa|Peradeniya|Colombo|Kelaniya|Ruhuna|Jayewardenepura|Sabaragamuwa|Rajarata|Wayamba|Uva\\s+Wellassa|Jaffna|KDU|Kotelawala|Polytechnic|Academy|VTA|NAITA|School|Vidyalaya|Edexcel|Cambridge|CIMA|ACCA|IESL)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern YEAR_RANGE_PATTERN = Pattern.compile(
            "(19\\d{2}|20\\d{2})\\s*[-–—to]+\\s*(19\\d{2}|20\\d{2}|Present|Ongoing|Current)",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern SINGLE_YEAR_PATTERN = Pattern.compile("\\b(19\\d{2}|20\\d{2})\\b");

    private static final Pattern GRADE_PATTERN = Pattern.compile(
            "(?:First\\s+Class(?:\\s+Honours|\\s+Hons)?|Second\\s+Class\\s+(?:Upper|Lower)(?:\\s+Division)?|Upper\\s+Second\\s+Class|Lower\\s+Second\\s+Class|General\\s+Pass|Distinction|Merit|Credit|GPA\\s*[:\\-]?\\s*[0-4](?:\\.\\d{1,2})?(?:\\s*/\\s*4(?:\\.0+)?)?|[0-4]\\.\\d{2}\\s*/\\s*4\\.0|\\b[1-3]A\\b|\\b2A\\s*1B\\b|\\bPassed\\b)",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern FIELD_IN_PATTERN = Pattern.compile(
            "(?:Honours|Hons|Degree|Diploma|Certificate|Bachelor|Master|B\\.?Sc\\.?|M\\.?Sc\\.?|B\\.?Eng\\.?|B\\.?Tech\\.?)\\s*(?:\\([^)]*\\))?\\s+(?:in|of)\\s+([A-Za-z&,/\\s]{3,55})",
            Pattern.CASE_INSENSITIVE
    );

    private static final Map<String, String> PROFESSIONAL_BODIES = Map.ofEntries(
            Map.entry("IESL", "IESL"),
            Map.entry("IIESL", "IIESL"),
            Map.entry("CIMA", "CIMA"),
            Map.entry("ACCA", "ACCA"),
            Map.entry("CA SRI LANKA", "CA Sri Lanka"),
            Map.entry("AAT", "AAT Sri Lanka"),
            Map.entry("BCS", "BCS"),
            Map.entry("IEEE", "IEEE"),
            Map.entry("IET", "IET"),
            Map.entry("CIPM", "CIPM")
    );

    public CvParseResponse parseCv(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please upload a non-empty PDF file.");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "resume.pdf";
        if (!originalName.toLowerCase().endsWith(".pdf")
                && !"application/pdf".equalsIgnoreCase(file.getContentType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PDF files (.pdf) are supported for CV parsing.");
        }

        String rawText;
        int pageCount;
        try (PDDocument document = Loader.loadPDF(file.getBytes())) {
            pageCount = document.getNumberOfPages();
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            rawText = stripper.getText(document);
        } catch (IOException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read this PDF file. Please ensure it is a valid text-based PDF (not a scanned image)."
            );
        }

        List<String> lines = Arrays.stream(rawText.split("\\r?\\n"))
                .map(line -> line.replaceAll("\\s+", " ").trim())
                .filter(line -> !line.isEmpty())
                .toList();

        List<String> educationLines = extractEducationSection(lines);
        List<EducationDto> parsed = parseLinesIntoQualifications(educationLines);

        // Fallback to scanning entire document if dedicated section header wasn't detected or yielded nothing
        if (parsed.isEmpty() && educationLines.size() != lines.size()) {
            parsed = parseLinesIntoQualifications(lines);
        }

        String message = parsed.isEmpty()
                ? "Scanned " + pageCount + " page(s), but no structured qualifications were auto-detected. You can add entries manually."
                : "Detected " + parsed.size() + " qualification(s) from " + pageCount + " PDF page(s). Review and import below.";

        return new CvParseResponse(originalName, pageCount, rawText.length(), parsed, message);
    }

    private List<String> extractEducationSection(List<String> lines) {
        List<String> collected = new ArrayList<>();
        boolean inEducation = false;

        for (String line : lines) {
            String normalized = line.replaceAll("^[•\\-*▪◦]\\s*", "").trim();
            if (EDU_SECTION_START.matcher(normalized).matches()) {
                inEducation = true;
                continue;
            }
            if (inEducation && NON_EDU_SECTION_START.matcher(normalized).matches()) {
                break;
            }
            if (inEducation) {
                collected.add(normalized);
            }
        }

        return collected.isEmpty() ? lines : collected;
    }

    private List<EducationDto> parseLinesIntoQualifications(List<String> lines) {
        List<EducationDto> results = new ArrayList<>();
        Set<String> seenKeys = new HashSet<>();

        for (int i = 0; i < lines.size(); i++) {
            String line = lines.get(i).replaceAll("^[•\\-*▪◦]\\s*", "").trim();
            if (line.length() < 4) continue;

            boolean hasQualKeyword = QUALIFICATION_KEYWORDS.matcher(line).find();
            boolean hasInstKeyword = INSTITUTION_KEYWORDS.matcher(line).find();

            if (!hasQualKeyword && !hasInstKeyword) {
                continue;
            }

            // Build a 1-3 line local block to capture institution/year/grade on the next line
            StringBuilder block = new StringBuilder(line);
            int consumed = 0;
            for (int look = 1; look <= 2 && (i + look) < lines.size(); look++) {
                String nextLine = lines.get(i + look).replaceAll("^[•\\-*▪◦]\\s*", "").trim();
                if (NON_EDU_SECTION_START.matcher(nextLine).matches() || EDU_SECTION_START.matcher(nextLine).matches()) {
                    break;
                }
                if (QUALIFICATION_KEYWORDS.matcher(nextLine).find()) {
                    break;
                }
                if (INSTITUTION_KEYWORDS.matcher(nextLine).find()
                        || GRADE_PATTERN.matcher(nextLine).find()
                        || SINGLE_YEAR_PATTERN.matcher(nextLine).find()) {
                    block.append(" | ").append(nextLine);
                    consumed = look;
                } else {
                    break;
                }
            }
            i += consumed;

            EducationDto candidate = buildEducationEntry(block.toString(), results.size() + 1);
            if (candidate == null) continue;

            String dedupKey = (candidate.title() + "|" + candidate.institution()).toLowerCase();
            if (seenKeys.add(dedupKey)) {
                results.add(candidate);
                if (results.size() >= 10) break;
            }
        }

        return results;
    }

    private EducationDto buildEducationEntry(String block, int index) {
        String[] segments = block.split("\\s*\\|\\s*|\\s+[-–—]\\s+|\\s*,\\s*(?=[A-Z])");

        String title = "";
        String institution = "";
        for (String seg : segments) {
            String cleaned = cleanSegment(seg);
            if (cleaned.isBlank()) continue;

            if (title.isBlank() && QUALIFICATION_KEYWORDS.matcher(cleaned).find()) {
                title = cleaned;
            } else if (institution.isBlank() && INSTITUTION_KEYWORDS.matcher(cleaned).find()) {
                institution = cleaned;
            }
        }

        if (title.isBlank() && !institution.isBlank() && QUALIFICATION_KEYWORDS.matcher(block).find()) {
            title = cleanSegment(segments[0]);
        }
        if (title.isBlank() && institution.isBlank()) {
            return null;
        }
        if (title.isBlank()) {
            title = "Academic / Technical Qualification";
        }
        if (institution.isBlank()) {
            // Check if a secondary segment looks like an institution name
            for (String seg : segments) {
                String cleaned = cleanSegment(seg);
                if (!cleaned.isBlank() && !cleaned.equals(title) && !GRADE_PATTERN.matcher(cleaned).matches()) {
                    institution = cleaned;
                    break;
                }
            }
        }

        String year = extractCompletionYear(block);
        String grade = extractMatch(GRADE_PATTERN, block);
        String field = extractFieldOfStudy(title + " " + block);
        String profBody = detectProfessionalBody(block);

        return new EducationDto(
                "cv-" + System.currentTimeMillis() + "-" + index,
                truncate(title, 180),
                truncate(institution.isBlank() ? "Recognized Institution" : institution, 180),
                truncate(field, 150),
                year,
                truncate(grade, 100),
                profBody
        );
    }

    private String cleanSegment(String raw) {
        String s = raw == null ? "" : raw.trim();
        s = YEAR_RANGE_PATTERN.matcher(s).replaceAll("").trim();
        s = s.replaceAll("\\(\\s*\\)", "").replaceAll("^[\\-|,:]+|[\\-|,:]+$", "").trim();
        return s;
    }

    private String extractCompletionYear(String text) {
        Matcher rangeMatcher = YEAR_RANGE_PATTERN.matcher(text);
        if (rangeMatcher.find()) {
            String end = rangeMatcher.group(2);
            if ("Present".equalsIgnoreCase(end) || "Ongoing".equalsIgnoreCase(end) || "Current".equalsIgnoreCase(end)) {
                return "Ongoing";
            }
            return end;
        }
        Matcher singleMatcher = SINGLE_YEAR_PATTERN.matcher(text);
        String lastYear = "";
        while (singleMatcher.find()) {
            lastYear = singleMatcher.group(1);
        }
        return lastYear;
    }

    private String extractMatch(Pattern pattern, String text) {
        Matcher m = pattern.matcher(text);
        return m.find() ? m.group().trim() : "";
    }

    private String extractFieldOfStudy(String text) {
        Matcher m = FIELD_IN_PATTERN.matcher(text);
        if (m.find()) {
            String candidate = m.group(1).split("\\s*(?:at|from|\\||-|–|,)\\s*")[0].trim();
            if (candidate.length() >= 3) {
                return candidate;
            }
        }
        return "";
    }

    private String detectProfessionalBody(String text) {
        String upper = text.toUpperCase(Locale.ROOT);
        for (Map.Entry<String, String> entry : PROFESSIONAL_BODIES.entrySet()) {
            if (Pattern.compile("\\b" + Pattern.quote(entry.getKey()) + "\\b").matcher(upper).find()) {
                return entry.getValue();
            }
        }
        return "";
    }

    private String truncate(String val, int max) {
        if (val == null) return "";
        return val.length() <= max ? val : val.substring(0, max).trim();
    }
}
