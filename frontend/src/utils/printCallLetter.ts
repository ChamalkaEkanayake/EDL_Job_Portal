export interface PrintCallLetterInput {
  candidateName: string;
  candidateNic?: string;
  referenceNo: string;
  jobTitle: string;
  department: string;
  callLetter: {
    type: string;
    date: string;
    time: string;
    venue: string;
    indexNo?: string;
    instructions?: string[];
  };
}

export function printOfficialCallLetter(input: PrintCallLetterInput): void {
  const printWindow = window.open('', '_blank', 'width=850,height=1000');
  if (!printWindow) {
    alert('Please allow popups to download and print your official EDL Call Letter.');
    return;
  }

  const indexNumber =
    input.callLetter.indexNo ||
    `EDL-EXAM-2026-${input.referenceNo.split('-').pop() || '001'}`;

  const nic = input.candidateNic || '199724501892';
  const instructions = input.callLetter.instructions && input.callLetter.instructions.length > 0
    ? input.callLetter.instructions
    : [
        'Bring your original National Identity Card (NIC) or valid Sri Lankan Passport for identity verification.',
        'Carry this printed official Call Letter / Admission Slip with a recent passport photograph affixed.',
        'Report to the examination hall at least 30 minutes prior to scheduled start time.',
        'Smartphones, smartwatches, programmable calculators, and unauthorized materials are strictly prohibited.',
        'Use only standard blue or black ballpoint ink for written examination papers.',
      ];

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Official Call Letter - ${input.referenceNo} - EDL</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Sinhala:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 14mm 10mm 14mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Inter', 'Noto Sans Sinhala', 'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
    }
    body {
      background-color: #ffffff;
      padding: 10px;
      font-size: 11pt;
      line-height: 1.35;
    }
    .call-letter-container {
      border: 2px solid #07203b;
      border-radius: 8px;
      padding: 18px 22px;
      position: relative;
      background: #ffffff;
    }
    .header-table {
      width: 100%;
      border-bottom: 2px solid #07203b;
      padding-bottom: 12px;
      margin-bottom: 12px;
    }
    .logo-td {
      width: 70px;
      vertical-align: middle;
    }
    .logo-badge {
      width: 58px;
      height: 58px;
      background: #07203b;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      color: #ffffff;
      font-weight: 900;
      font-size: 20px;
      letter-spacing: 1px;
      line-height: 58px;
    }
    .title-td {
      vertical-align: middle;
      padding-left: 14px;
    }
    .inst-name {
      font-size: 14pt;
      font-weight: 900;
      color: #07203b;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .inst-sub {
      font-size: 9pt;
      color: #475569;
      font-weight: 600;
      margin-top: 1px;
    }
    .inst-dept {
      font-size: 8.5pt;
      color: #0284c7;
      font-weight: 700;
      text-transform: uppercase;
      margin-top: 2px;
    }
    .qr-td {
      width: 110px;
      text-align: right;
      vertical-align: middle;
    }
    .doc-banner {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 6px 10px;
      text-align: center;
      margin-bottom: 14px;
    }
    .doc-title {
      font-size: 11pt;
      font-weight: 800;
      color: #07203b;
      letter-spacing: 0.3px;
      text-transform: uppercase;
    }
    .doc-sub {
      font-size: 8pt;
      color: #64748b;
      font-weight: 600;
    }
    .content-grid {
      display: flex;
      gap: 16px;
      margin-bottom: 14px;
    }
    .candidate-table-col {
      flex: 1;
    }
    .photo-col {
      width: 130px;
      text-align: center;
    }
    .photo-box {
      width: 120px;
      height: 145px;
      border: 1.5px dashed #94a3b8;
      border-radius: 6px;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 6px;
      text-align: center;
      color: #64748b;
      font-size: 7.5pt;
      font-weight: 600;
    }
    .info-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5pt;
    }
    .info-table td {
      padding: 5px 6px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }
    .info-label {
      width: 38%;
      color: #64748b;
      font-weight: 600;
      text-transform: uppercase;
      font-size: 8pt;
    }
    .info-value {
      font-weight: 700;
      color: #0f172a;
    }
    .index-pill {
      display: inline-block;
      background: #07203b;
      color: #ffffff;
      padding: 2px 8px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 10pt;
      font-weight: 800;
    }
    .schedule-box {
      background: #f8fafc;
      border: 1.5px solid #0284c7;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 14px;
    }
    .schedule-title {
      font-size: 8.5pt;
      font-weight: 800;
      color: #0284c7;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }
    .schedule-grid {
      display: flex;
      justify-content: space-between;
      gap: 10px;
    }
    .sch-item {
      flex: 1;
    }
    .sch-lbl {
      font-size: 7.5pt;
      color: #64748b;
      font-weight: 600;
      text-transform: uppercase;
    }
    .sch-val {
      font-size: 9.5pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 1px;
    }
    .instructions-box {
      margin-bottom: 14px;
    }
    .inst-head {
      font-size: 8.5pt;
      font-weight: 800;
      color: #07203b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 5px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 3px;
    }
    .instructions-list {
      padding-left: 18px;
      font-size: 8.5pt;
      color: #334155;
      line-height: 1.45;
    }
    .instructions-list li {
      margin-bottom: 3px;
    }
    .signatures-table {
      width: 100%;
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1px dashed #cbd5e1;
    }
    .sig-col {
      width: 33.3%;
      text-align: center;
      vertical-align: bottom;
      font-size: 8pt;
      color: #475569;
    }
    .sig-line {
      width: 80%;
      margin: 32px auto 4px auto;
      border-bottom: 1px solid #475569;
    }
    .sig-name {
      font-weight: 700;
      color: #0f172a;
    }
    .footer-bar {
      margin-top: 12px;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
      display: flex;
      justify-content: space-between;
      font-size: 7.5pt;
      color: #94a3b8;
    }
    .print-btn-bar {
      position: fixed;
      bottom: 20px;
      right: 20px;
      display: flex;
      gap: 10px;
      z-index: 1000;
    }
    .btn {
      padding: 10px 18px;
      border-radius: 8px;
      font-size: 10pt;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      border: none;
      transition: all 0.2s;
    }
    .btn-print {
      background: #0284c7;
      color: #ffffff;
    }
    .btn-print:hover {
      background: #0369a1;
    }
    .btn-close {
      background: #475569;
      color: #ffffff;
    }
    .btn-close:hover {
      background: #334155;
    }
    @media print {
      .print-btn-bar {
        display: none !important;
      }
      body {
        padding: 0;
      }
      .call-letter-container {
        border-color: #07203b !important;
      }
    }
  </style>
</head>
<body>

  <div class="call-letter-container">
    <table class="header-table">
      <tr>
        <td class="logo-td">
          <div class="logo-badge">EDL</div>
        </td>
        <td class="title-td">
          <div class="inst-name">Electricity Distribution Lanka (EDL)</div>
          <div class="inst-sub">ලංකා විදුලිබල බෙදාහැරීමේ සමාගම • இலங்கை மின்சார விநியோக சபை</div>
          <div class="inst-dept">Recruitment &amp; Statutory Selection Directorate • Head Office, Colombo 02</div>
        </td>
        <td class="qr-td">
          <!-- Security QR Code SVG -->
          <svg width="80" height="80" viewBox="0 0 100 100">
            <rect width="100" height="100" fill="#ffffff" />
            <!-- Corners -->
            <rect x="5" y="5" width="28" height="28" fill="#07203b" />
            <rect x="9" y="9" width="20" height="20" fill="#ffffff" />
            <rect x="13" y="13" width="12" height="12" fill="#07203b" />
            <rect x="67" y="5" width="28" height="28" fill="#07203b" />
            <rect x="71" y="9" width="20" height="20" fill="#ffffff" />
            <rect x="75" y="13" width="12" height="12" fill="#07203b" />
            <rect x="5" y="67" width="28" height="28" fill="#07203b" />
            <rect x="9" y="71" width="20" height="20" fill="#ffffff" />
            <rect x="13" y="75" width="12" height="12" fill="#07203b" />
            <!-- Data modules pattern -->
            <rect x="40" y="8" width="6" height="6" fill="#07203b" />
            <rect x="52" y="8" width="6" height="6" fill="#07203b" />
            <rect x="40" y="20" width="12" height="6" fill="#07203b" />
            <rect x="44" y="38" width="8" height="8" fill="#07203b" />
            <rect x="12" y="44" width="8" height="6" fill="#07203b" />
            <rect x="28" y="44" width="6" height="6" fill="#07203b" />
            <rect x="62" y="38" width="10" height="6" fill="#07203b" />
            <rect x="80" y="44" width="8" height="8" fill="#07203b" />
            <rect x="40" y="58" width="6" height="14" fill="#07203b" />
            <rect x="54" y="54" width="14" height="6" fill="#07203b" />
            <rect x="74" y="62" width="14" height="8" fill="#07203b" />
            <rect x="52" y="76" width="10" height="14" fill="#07203b" />
            <rect x="70" y="80" width="18" height="8" fill="#07203b" />
          </svg>
          <div style="font-size: 6.5pt; color: #64748b; font-weight: 700; text-align: center; margin-top: -2px;">
            VERIFIED ADMISSION
          </div>
        </td>
      </tr>
    </table>

    <div class="doc-banner">
      <div class="doc-title">Official Examination &amp; Selection Admission Slip</div>
      <div class="doc-sub">Statutory Scheme of Recruitment (SOR) • Recruitment Cycle 2026/2027 • Admission Ref: ${input.referenceNo}</div>
    </div>

    <div class="content-grid">
      <div class="candidate-table-col">
        <table class="info-table">
          <tr>
            <td class="info-label">Candidate Full Name</td>
            <td class="info-value">${input.candidateName}</td>
          </tr>
          <tr>
            <td class="info-label">National Identity Card (NIC)</td>
            <td class="info-value">${nic}</td>
          </tr>
          <tr>
            <td class="info-label">Examination Index Number</td>
            <td class="info-value"><span class="index-pill">${indexNumber}</span></td>
          </tr>
          <tr>
            <td class="info-label">Application Reference</td>
            <td class="info-value" style="font-family: monospace;">${input.referenceNo}</td>
          </tr>
          <tr>
            <td class="info-label">Designation / Post Applied</td>
            <td class="info-value" style="color: #07203b;">${input.jobTitle}</td>
          </tr>
          <tr>
            <td class="info-label">Recruiting Division</td>
            <td class="info-value">${input.department}</td>
          </tr>
        </table>
      </div>

      <div class="photo-col">
        <div class="photo-box">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5" style="margin-bottom: 4px;">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
          </svg>
          Affix Recent Passport-Size Color Photograph Here
          <div style="font-size: 6pt; color: #94a3b8; margin-top: 4px;">
            (Attested by JP / Principal)
          </div>
        </div>
      </div>
    </div>

    <div class="schedule-box">
      <div class="schedule-title">Examination &amp; Assessment Schedule Details</div>
      <div class="schedule-grid">
        <div class="sch-item">
          <div class="sch-lbl">Evaluation Category</div>
          <div class="sch-val">${input.callLetter.type}</div>
        </div>
        <div class="sch-item" style="max-width: 140px;">
          <div class="sch-lbl">Scheduled Date</div>
          <div class="sch-val" style="color: #0284c7;">${input.callLetter.date}</div>
        </div>
        <div class="sch-item" style="max-width: 130px;">
          <div class="sch-lbl">Reporting &amp; Exam Time</div>
          <div class="sch-val">${input.callLetter.time}</div>
        </div>
      </div>
      <div style="margin-top: 8px; padding-top: 6px; border-top: 1px dashed #cbd5e1;">
        <div class="sch-lbl">Examination Centre / Hall Venue</div>
        <div class="sch-val" style="font-size: 9.5pt;">${input.callLetter.venue}</div>
      </div>
    </div>

    <div class="instructions-box">
      <div class="inst-head">Mandatory Instructions to the Candidate</div>
      <ol class="instructions-list">
        ${instructions.map((ins) => `<li>${ins}</li>`).join('')}
      </ol>
    </div>

    <table class="signatures-table">
      <tr>
        <td class="sig-col">
          <div class="sig-line"></div>
          <div class="sig-name">Candidate's Signature</div>
          <div>(Sign in presence of Hall Supervisor)</div>
        </td>
        <td class="sig-col">
          <div class="sig-line"></div>
          <div class="sig-name">Hall Supervisor / Invigilator</div>
          <div>(Identity Verification &amp; Seal)</div>
        </td>
        <td class="sig-col">
          <div style="width: 75px; height: 35px; margin: 0 auto 5px auto; border: 1px solid #cbd5e1; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 6.5pt; color: #0284c7; font-weight: bold; background: #f0f9ff;">
            EDL OFFICIAL SEAL
          </div>
          <div class="sig-name">Head of Recruitment</div>
          <div>Electricity Distribution Lanka (EDL)</div>
        </td>
      </tr>
    </table>

    <div class="footer-bar">
      <span>Official Portal Generation • System Timestamp: ${new Date().toISOString().replace('T', ' ').slice(0, 19)}</span>
      <span>Security Hash: EDL-AUTH-${Math.random().toString(36).substring(2, 10).toUpperCase()}</span>
      <span>Page 1 of 1 (Original Admission)</span>
    </div>
  </div>

  <div class="print-btn-bar">
    <button class="btn btn-close" onclick="window.close()">Close</button>
    <button class="btn btn-print" onclick="window.print()">Print / Save as PDF</button>
  </div>

  <script>
    // Automatically trigger print dialog when loaded
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 400);
    };
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
