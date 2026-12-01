import type { HrApplication } from '../types';

export function printOfficialBoardResolution(application: HrApplication): void {
  const printWindow = window.open('', '_blank', 'width=880,height=1020');
  if (!printWindow) {
    alert('Please allow popups to download and print the Official Board Resolution.');
    return;
  }

  const totalScore = (application.examMarks || 0) + (application.interviewMarks || 0);
  const isApproved = application.status === 'Approved';
  const minuteCode = `EDL/BOD/RES/2026/${application.referenceNo.split('-').pop() || '001'}`;
  const issuedDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Board Resolution - ${application.referenceNo} - EDL</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Sinhala:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 15mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Inter', 'Noto Sans Sinhala', 'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
    }
    body {
      background: #ffffff;
      padding: 12px;
      font-size: 10.5pt;
      line-height: 1.45;
    }
    .sheet {
      border: 2px solid #07203b;
      border-radius: 8px;
      padding: 20px 24px;
      background: #ffffff;
    }
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #07203b;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .brand-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .crest {
      width: 54px;
      height: 54px;
      border-radius: 8px;
      background: #07203b;
      color: #fbbf24;
      font-weight: 800;
      font-size: 15pt;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #f59e0b;
      letter-spacing: 0.5px;
    }
    .org-name {
      font-size: 13pt;
      font-weight: 800;
      color: #07203b;
      text-transform: uppercase;
    }
    .org-sub {
      font-size: 8.5pt;
      color: #475569;
    }
    .minute-box {
      text-align: right;
      font-size: 8.5pt;
      color: #334155;
    }
    .minute-box strong {
      display: block;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #07203b;
      font-size: 9.5pt;
    }
    .banner {
      background: #07203b;
      color: #ffffff;
      text-align: center;
      padding: 8px 12px;
      border-radius: 6px;
      margin-bottom: 14px;
    }
    .banner h1 {
      color: #ffffff;
      font-size: 11.5pt;
      letter-spacing: 0.8px;
      text-transform: uppercase;
    }
    .banner p {
      color: #cbd5e1;
      font-size: 8.5pt;
      margin-top: 2px;
    }
    .status-strip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      border-radius: 6px;
      margin-bottom: 14px;
      border: 1.5px solid ${isApproved ? '#10b981' : '#f43f5e'};
      background: ${isApproved ? '#ecfdf5' : '#fff1f2'};
    }
    .status-strip span {
      font-size: 9pt;
      font-weight: 700;
      color: #334155;
      text-transform: uppercase;
    }
    .status-pill {
      font-size: 10.5pt;
      font-weight: 800;
      color: ${isApproved ? '#047857' : '#be123c'} !important;
    }
    table.details {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
    }
    table.details td {
      border: 1px solid #cbd5e1;
      padding: 7px 10px;
      font-size: 9.5pt;
    }
    table.details td.label {
      width: 34%;
      background: #f8fafc;
      font-weight: 700;
      color: #334155;
    }
    .scores-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 14px;
    }
    .score-box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px 10px;
      text-align: center;
      background: #f8fafc;
    }
    .score-box.total {
      background: #07203b;
      border-color: #07203b;
    }
    .score-box .lbl {
      font-size: 8pt;
      text-transform: uppercase;
      color: #64748b;
      font-weight: 700;
    }
    .score-box.total .lbl,
    .score-box.total .val {
      color: #ffffff;
    }
    .score-box .val {
      font-size: 13pt;
      font-weight: 800;
      margin-top: 2px;
    }
    .remarks-card {
      border: 1px solid #bae6fd;
      background: #f0f9ff;
      border-radius: 6px;
      padding: 10px 12px;
      margin-bottom: 12px;
    }
    .remarks-card h3 {
      font-size: 9pt;
      text-transform: uppercase;
      color: #0369a1;
      margin-bottom: 4px;
    }
    .remarks-card p {
      font-size: 9.5pt;
      color: #0c4a6e;
    }
    .sig-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
      margin-top: 28px;
      padding-top: 12px;
    }
    .sig-box {
      text-align: center;
      font-size: 8.5pt;
      color: #475569;
    }
    .sig-line {
      border-top: 1px dashed #64748b;
      padding-top: 6px;
      font-weight: 700;
      color: #0f172a;
    }
    .footer-note {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      font-size: 8pt;
      color: #64748b;
      text-align: center;
    }
    .toolbar {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-bottom: 12px;
    }
    .btn {
      padding: 7px 14px;
      border-radius: 6px;
      border: none;
      font-size: 9.5pt;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-print {
      background: #0284c7;
      color: #ffffff;
    }
    .btn-close {
      background: #e2e8f0;
      color: #334155;
    }
    @media print {
      .no-print { display: none !important; }
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <button class="btn btn-print" onclick="window.print()">Print / Save PDF</button>
    <button class="btn btn-close" onclick="window.close()">Close</button>
  </div>

  <div class="sheet">
    <div class="header-row">
      <div class="brand-left">
        <div class="crest">EDL</div>
        <div>
          <div class="org-name">Electricity Distribution Lanka (EDL)</div>
          <div class="org-sub">Board of Directors • Recruitment & Selection Secretariat</div>
          <div class="org-sub">No. 50, Sir Chittampalam A. Gardiner Mawatha, Colombo 02</div>
        </div>
      </div>
      <div class="minute-box">
        <span>Resolution Ref</span>
        <strong>${minuteCode}</strong>
        <span>Date: ${issuedDate}</span>
      </div>
    </div>

    <div class="banner">
      <h1>Official Board Recruitment Resolution Minute</h1>
      <p>Certified Record of Final Selection & Ratification Decision</p>
    </div>

    <div class="status-strip">
      <span>Final Board Determination</span>
      <span class="status-pill">${application.status.toUpperCase()}</span>
    </div>

    <table class="details">
      <tr>
        <td class="label">Application Reference No.</td>
        <td><strong>${application.referenceNo}</strong> (${application.jobCode})</td>
      </tr>
      <tr>
        <td class="label">Candidate Full Name</td>
        <td><strong>${application.candidateName}</strong></td>
      </tr>
      <tr>
        <td class="label">NIC / National Identity No.</td>
        <td>${application.candidateNic}</td>
      </tr>
      <tr>
        <td class="label">Designation / Post Applied</td>
        <td>${application.jobTitle}</td>
      </tr>
      <tr>
        <td class="label">EDL Division</td>
        <td>${application.department}</td>
      </tr>
      <tr>
        <td class="label">Academic & Professional Summary</td>
        <td>${application.educationSummary} (${application.experienceYears} yrs experience)</td>
      </tr>
    </table>

    <div class="scores-grid">
      <div class="score-box">
        <div class="lbl">Written Exam Score</div>
        <div class="val">${application.examMarks ?? '—'} / 100</div>
      </div>
      <div class="score-box">
        <div class="lbl">Structured Interview</div>
        <div class="val">${application.interviewMarks ?? '—'} / 100</div>
      </div>
      <div class="score-box total">
        <div class="lbl">Combined Merit Score</div>
        <div class="val">${totalScore > 0 ? totalScore : '—'} / 200</div>
      </div>
    </div>

    ${
      application.hrRemarks
        ? `<div class="remarks-card">
             <h3>HR Selection Panel Recommendation</h3>
             <p>${application.hrRemarks}</p>
           </div>`
        : ''
    }

    <div class="remarks-card">
      <h3>Director Board Remarks & Resolution Directive</h3>
      <p>${application.boardRemarks || application.statusRemark || 'Ratified in accordance with the EDL Scheme of Recruitment.'}</p>
    </div>

    <div class="sig-grid">
      <div class="sig-box">
        <div class="sig-line">Chairman / Board Representative</div>
        <div>Board of Directors, EDL</div>
      </div>
      <div class="sig-box">
        <div class="sig-line">Director — Human Resources</div>
        <div>HR & Selection Directorate</div>
      </div>
      <div class="sig-box">
        <div class="sig-line">Company Secretary</div>
        <div>EDL Official Seal</div>
      </div>
    </div>

    <div class="footer-note">
      System-generated certified minute record from the EDL Job & Recruitment Portal. Keep for statutory audit compliance.
    </div>
  </div>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 450);
}
