-- CEB Job & Recruitment Portal — Initial Seed Data (V2)

INSERT INTO departments (code, name, head_of_division, assigned_hr_coordinator, location, status)
VALUES
    ('TRN-01', 'Transmission Division', 'Eng. R. M. Wickramasuriya', 'Nimali Senanayake', 'Head Office, Colombo 02', 'Active'),
    ('GEN-02', 'Generation Division', 'Eng. S. Abeysekara', 'Tharindu Jayawardena', 'Laxapana & Hydro Complex', 'Active'),
    ('DST-03', 'Distribution Division', 'Eng. K. Gunawardena', 'Nimali Senanayake', 'Regional Operations (Colombo / Kandy)', 'Active'),
    ('ITD-04', 'Information Technology Division', 'Eng. D. Rajapaksha', 'Tharindu Jayawardena', 'Colombo 02', 'Active'),
    ('FIN-05', 'Finance Division', 'Mrs. A. Fernando', 'Nimali Senanayake', 'Head Office, Colombo 02', 'Active'),
    ('HRD-06', 'Human Resources Division', 'Mrs. Nimali Senanayake', 'Nimali Senanayake', 'Head Office, Colombo 02', 'Active');

INSERT INTO portal_settings (
    id, recruitment_cycle, max_upload_size_mb, allowed_file_types,
    session_timeout_minutes, allow_applicant_registration,
    require_jp_certification_notice, automated_candidate_alerts,
    maintenance_mode, announcement_banner
) VALUES (
    1, '2026/2027', 5, 'PDF_ONLY',
    30, TRUE, TRUE, TRUE, FALSE,
    '2026/2027 Statutory Gazette recruitment cycle is currently active. Ensure all certified PDF uploads are clear and legible.'
);

INSERT INTO notification_templates (
    event_key, title, trigger_status, email_enabled, sms_enabled, portal_enabled,
    subject, body, footer_disclaimer, last_updated
) VALUES
(
    'APPLICATION_SUBMITTED',
    'Application Acknowledgement',
    'Submitted',
    TRUE, TRUE, TRUE,
    'CEB Recruitment: Application Received ({{referenceNo}}) — {{jobTitle}}',
    E'Dear {{candidateName}},\n\nYour application for the position of {{jobTitle}} under {{division}} has been successfully registered with reference number {{referenceNo}} on {{date}}.\n\nYou may monitor preliminary HR screening updates directly from your Candidate Dashboard.',
    'Ceylon Electricity Board never charges application or processing fees. Report suspicious requests to 1987.',
    '2026-11-18'
),
(
    'FURTHER_INFO_REQUESTED',
    'Further Information / Document Re-upload',
    'Requires Further Information',
    TRUE, TRUE, TRUE,
    'Action Required ({{referenceNo}}): Additional Verification Needed for {{jobTitle}}',
    E'Dear {{candidateName}},\n\nDuring preliminary scrutiny of your application ({{referenceNo}}) for {{jobTitle}}, the HR Recruitment Unit noted the following requirement:\n\n"{{remark}}"\n\nPlease sign in to the CEB Job Portal and upload a clear JP-certified PDF copy before the specified deadline.',
    'Applications with unverified scans will not proceed to technical eligibility scoring under the SOR.',
    '2026-11-20'
),
(
    'SHORTLISTED_CALL_LETTER',
    'Written Exam / Interview Call Letter',
    'Shortlisted',
    TRUE, TRUE, TRUE,
    'Official Call Letter ({{referenceNo}}): Shortlisted for {{jobTitle}}',
    E'Dear {{candidateName}},\n\nCongratulations. Your application ({{referenceNo}}) for {{jobTitle}} ({{division}}) has been shortlisted.\n\nPlease log in to "My Applications" on the CEB Job Portal to download and print your official Written Aptitude / Interview Call Letter scheduled for {{date}}.',
    'Bring your original NIC and original academic certificates to the examination/interview venue.',
    '2026-11-22'
),
(
    'BOARD_APPROVED',
    'Director Board Approval & Offer Dispatch',
    'Approved',
    TRUE, FALSE, TRUE,
    'Appointment Approval Notice ({{referenceNo}}) — Ceylon Electricity Board',
    E'Dear {{candidateName}},\n\nWe are pleased to inform you that the CEB Board of Directors has approved your selection for the post of {{jobTitle}} ({{division}}) under reference {{referenceNo}}.\n\nYour formal appointment offer letter is being dispatched via registered post and official email.',
    'Recruitment & Selection Branch, Ceylon Electricity Board Head Office, Colombo 02.',
    '2026-11-24'
);

INSERT INTO job_vacancies (
    job_code, title, department, location, employment_type,
    vacancies_count, closing_date, description, qualifications, requirements, status, created_at
) VALUES
(
    'CEB-REC-2026-001',
    'Electrical Engineer (Transmission & Grid Planning)',
    'Transmission Division',
    'Head Office, Colombo / Substation Networks',
    'Permanent', 5, '2026-12-15',
    'Responsible for power system analysis, transmission line protection schemes, and grid expansion feasibility studies across Sri Lanka.',
    E'B.Sc. Engineering degree in Electrical / Power Engineering recognized by IESL\nMinimum of 2 years post-qualifying field experience in HV/MV systems\nAge below 35 years as of the closing date',
    E'Valid registration with IESL as an Associate or Corporate Member\nStrong analytical proficiency in power flow simulation software (e.g. PSS/E, DigSILENT)\nValid driving license',
    'PUBLISHED', '2026-11-01'
),
(
    'CEB-REC-2026-002',
    'Assistant Civil Engineer (Hydro Generation Projects)',
    'Generation Division',
    'Laxapana & Kotmale Hydro Complex',
    'Permanent', 3, '2026-12-20',
    'Supervision of structural maintenance for dams, tunnels, penstocks, and powerhouses within major hydroelectric catchment reservoirs.',
    E'B.Sc. in Civil Engineering from a recognized university\nExperience in hydraulic structures or dam monitoring is an added advantage\nAge below 32 years',
    E'Sound knowledge of geotechnical inspections and concrete durability tests\nWillingness to work stationed at hydro catchment project sites',
    'PUBLISHED', '2026-11-05'
),
(
    'CEB-REC-2026-003',
    'Systems & Network Engineer (Smart Grid Operations)',
    'Information Technology Division',
    'Colombo',
    'Permanent', 2, '2026-12-25',
    'Maintenance and cybersecurity hardening of SCADA networks, AMI smart metering telemetry, and enterprise cloud infrastructure.',
    E'B.Sc. in Computer Engineering, Computer Science or equivalent\nIndustry certifications (CCNA/CCNP, RHCSA, or AWS/Azure)\n2+ years in OT/SCADA network security',
    E'Hands-on knowledge in Linux, industrial firewalls, and microservice architectures\nExperience with database clustering and real-time telemetry protocols',
    'PUBLISHED', '2026-11-10'
),
(
    'CEB-REC-2026-004',
    'Accountant (Financial Management & Audit)',
    'Finance Division',
    'Head Office, Colombo 02',
    'Permanent', 2, '2026-12-28',
    'Oversee financial reporting, capital project budgeting, tariff cost analysis, and statutory audit coordination across regional divisions.',
    E'Associate Member of CA Sri Lanka, CIMA, or ACCA\nB.Sc. in Accountancy / Financial Management from a recognized university\nMinimum 3 years post-qualifying experience in a large public or corporate entity',
    E'Proficiency in ERP accounting modules and Sri Lanka Accounting Standards (LKAS/SLFRS)\nStrong analytical and regulatory compliance reporting skills',
    'PUBLISHED', '2026-11-12'
),
(
    'CEB-REC-2026-005',
    'Electrical Superintendent (Distribution Operations)',
    'Distribution Division',
    'Kandy & Central Province Regions',
    'Contract', 6, '2026-12-30',
    'Coordinate 33kV/11kV distribution network maintenance, breakdown restoration teams, and new consumer service connections.',
    E'National Diploma in Technology (NDT) or HNDE in Electrical Engineering\nMinimum 3 years hands-on experience in medium/low voltage distribution networks',
    E'Strong field leadership and safety compliance awareness (CEB Safety Manual)\nWillingness to participate in emergency breakdown restoration rosters',
    'PUBLISHED', '2026-11-15'
);
