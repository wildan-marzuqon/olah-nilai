/**
 * OlahNilai - Google Apps Script Backend
 *
 * Cara Pasang:
 * 1. Buat Google Spreadsheet baru.
 * 2. Buka menu Extensions > Apps Script.
 * 3. Hapus isi default, paste seluruh kode ini, lalu Save.
 * 4. Klik Deploy > New deployment > pilih type "Web app".
 * 5. Execute as: "Me", Who has access: "Anyone".
 * 6. Klik Deploy, salin Web App URL, lalu tempel di aplikasi OlahNilai ("Atur Koneksi Google Sheet").
 */

const SHEET_CLASSES = 'Kelas';
const SHEET_STUDENTS = 'Siswa_Nilai';
const SHEET_FORMULA = 'Pengaturan_Formula';
const SHEET_KEYWORDS = 'Kata_Kunci';

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let shClass = ss.getSheetByName(SHEET_CLASSES);
  if (!shClass) {
    shClass = ss.insertSheet(SHEET_CLASSES);
    shClass.appendRow(['id', 'name', 'kkm', 'stale']);
  }

  let shStudent = ss.getSheetByName(SHEET_STUDENTS);
  if (!shStudent) {
    shStudent = ss.insertSheet(SHEET_STUDENTS);
    shStudent.appendRow([
      'id', 'classId', 'nis', 'nama',
      'tugas', 'kerajinan', 'uts', 'pas',
      'catatanGuru', 'skorAI', 'catatanAI', 'nilaiAkhir', 'breakdown'
    ]);
  }

  let shFormula = ss.getSheetByName(SHEET_FORMULA);
  if (!shFormula) {
    shFormula = ss.insertSheet(SHEET_FORMULA);
    shFormula.appendRow(['key', 'value']);
  }

  let shKeywords = ss.getSheetByName(SHEET_KEYWORDS);
  if (!shKeywords) {
    shKeywords = ss.insertSheet(SHEET_KEYWORDS);
    shKeywords.appendRow(['type', 'word']);
  }

  return { shClass, shStudent, shFormula, shKeywords };
}

function doGet() {
  const { shClass, shStudent, shFormula, shKeywords } = ensureSheets_();

  const classRows = shClass.getDataRange().getValues();
  const classes = [];
  for (let i = 1; i < classRows.length; i++) {
    const r = classRows[i];
    if (!r[0]) continue;
    classes.push({
      id: String(r[0]),
      name: String(r[1]),
      kkm: Number(r[2]) || 75,
      stale: r[3] === true || r[3] === 'TRUE'
    });
  }

  const studentRows = shStudent.getDataRange().getValues();
  const students = [];
  for (let i = 1; i < studentRows.length; i++) {
    const r = studentRows[i];
    if (!r[0]) continue;
    students.push({
      id: String(r[0]),
      classId: String(r[1]),
      nis: String(r[2]),
      nama: String(r[3]),
      tugas: Number(r[4]) || 0,
      kerajinan: Number(r[5]) || 0,
      uts: Number(r[6]) || 0,
      pas: Number(r[7]) || 0,
      catatanGuru: String(r[8] || ''),
      skorAI: r[9] === '' || r[9] === null ? null : Number(r[9]),
      catatanAI: String(r[10] || ''),
      nilaiAkhir: r[11] === '' || r[11] === null ? null : Number(r[11]),
      breakdown: String(r[12] || '')
    });
  }

  const formulaRows = shFormula.getDataRange().getValues();
  const formula = {};
  for (let i = 1; i < formulaRows.length; i++) {
    const r = formulaRows[i];
    if (r[0]) formula[String(r[0])] = Number(r[1]);
  }

  const kwRows = shKeywords.getDataRange().getValues();
  const keywords = { positive: [], negative: [] };
  for (let i = 1; i < kwRows.length; i++) {
    const r = kwRows[i];
    if (r[0] === 'positive' && r[1]) keywords.positive.push(String(r[1]));
    if (r[0] === 'negative' && r[1]) keywords.negative.push(String(r[1]));
  }

  const responseObj = { classes, students, formula };
  if (keywords.positive.length > 0 || keywords.negative.length > 0) {
    responseObj.keywords = keywords;
  }

  return ContentService
    .createTextOutput(JSON.stringify(responseObj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const { shClass, shStudent, shFormula, shKeywords } = ensureSheets_();
  const payload = JSON.parse(e.postData.contents || '{}');

  if (payload.action === 'syncAll') {
    // Sync Classes
    shClass.clearContents();
    const classData = [['id', 'name', 'kkm', 'stale']];
    (payload.classes || []).forEach(c => {
      classData.push([c.id, c.name, Number(c.kkm) || 75, Boolean(c.stale)]);
    });
    shClass.getRange(1, 1, classData.length, 4).setValues(classData);

    // Sync Students
    shStudent.clearContents();
    const studentData = [[
      'id', 'classId', 'nis', 'nama',
      'tugas', 'kerajinan', 'uts', 'pas',
      'catatanGuru', 'skorAI', 'catatanAI', 'nilaiAkhir', 'breakdown'
    ]];
    (payload.students || []).forEach(s => {
      studentData.push([
        s.id,
        s.classId,
        s.nis,
        s.nama,
        Number(s.tugas) || 0,
        Number(s.kerajinan) || 0,
        Number(s.uts) || 0,
        Number(s.pas) || 0,
        s.catatanGuru || '',
        s.skorAI === null || s.skorAI === undefined ? '' : Number(s.skorAI),
        s.catatanAI || '',
        s.nilaiAkhir === null || s.nilaiAkhir === undefined ? '' : Number(s.nilaiAkhir),
        s.breakdown || ''
      ]);
    });
    shStudent.getRange(1, 1, studentData.length, 13).setValues(studentData);

    // Sync Formula
    shFormula.clearContents();
    const formulaData = [['key', 'value']];
    const f = payload.formula || {};
    Object.keys(f).forEach(k => {
      formulaData.push([k, Number(f[k])]);
    });
    shFormula.getRange(1, 1, formulaData.length, 2).setValues(formulaData);

    // Sync Keywords
    if (payload.keywords) {
      shKeywords.clearContents();
      const kwData = [['type', 'word']];
      (payload.keywords.positive || []).forEach(w => kwData.push(['positive', String(w)]));
      (payload.keywords.negative || []).forEach(w => kwData.push(['negative', String(w)]));
      shKeywords.getRange(1, 1, kwData.length, 2).setValues(kwData);
    }
  }

  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok' }))
    .setMimeType(ContentService.MimeType.JSON);
}
