/**
 * Automated Formula & Edge-Case Test Suite — OlahNilai
 * Jalankan: node test_formula.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const htmlPath = path.join(__dirname, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error('Tag <script> tidak ditemukan di index.html');

const elements = {};
const makeEl = (id = '') => {
  if (id && elements[id]) return elements[id];
  const el = {
    addEventListener: () => {},
    appendChild: () => {},
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    classList: { add: () => {}, remove: () => {} },
    style: {},
    value: '',
    textContent: '',
    innerHTML: '',
    checked: true
  };
  if (id) elements[id] = el;
  return el;
};

const mockDoc = {
  getElementById: (id) => makeEl(id),
  createElement: () => makeEl(),
  querySelectorAll: () => [],
  addEventListener: () => {}
};

const sandbox = {
  window: { scrollTo: () => {}, addEventListener: () => {} },
  document: mockDoc,
  navigator: { sendBeacon: () => true },
  fetch: () => Promise.resolve({ ok: true, json: async () => ({}) }),
  Blob: global.Blob,
  localStorage: { getItem: () => null, setItem: () => {} },
  structuredClone: global.structuredClone,
  console, Math, Number, String, Boolean, Array, Object, Map, Date, JSON, setTimeout, clearTimeout
};

vm.createContext(sandbox);
vm.runInContext(
  scriptMatch[1] +
  '; globalThis._exports = { DEFAULT_FORMULA, computeNilaiAsli, normalizeLevel, getNonAcademicPoints, analyzeTeacherNote, getCatatanPoints, calculateStudentResult, runLocalScoring, renderStats, getState: () => state };',
  sandbox
);

const api = sandbox._exports;
let passed = 0, failed = 0;
const results = [];

function assert(id, name, cond, detail = '') {
  if (cond) { passed++; results.push({ id, name, status: 'PASS', detail }); }
  else { failed++; results.push({ id, name, status: 'FAIL', detail }); }
}

// TC-01: Hitung Nilai Asli (34/33/33)
const raw1 = api.computeNilaiAsli({ tugas: 80, sts: 70, sas: 75 }, api.DEFAULT_FORMULA);
assert('TC-01', 'Hitung Nilai Asli (34/33/33)', raw1 === 75.1, `Expected 75.1, got ${raw1}`);

// TC-02: Proteksi Bobot 0% (Anti-NaN)
const rawZeroW = api.computeNilaiAsli({ tugas: 80, sts: 80, sas: 80 }, { wTugas: 0, wSts: 0, wSas: 0 });
assert('TC-02', 'Proteksi Bobot 0% (Anti-NaN)', !Number.isNaN(rawZeroW), `Got ${rawZeroW}`);

// TC-03: Anti-Sama di KKM (50 vs 60 vs 70 semua pasif/Rendah)
const clsAntiSama = [
  { id: '1', tugas: 50, sts: 50, sas: 50, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' },
  { id: '2', tugas: 60, sts: 60, sas: 60, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' },
  { id: '3', tugas: 70, sts: 70, sas: 70, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' },
  { id: '4', tugas: 80, sts: 80, sas: 80, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' }
];
api.runLocalScoring(clsAntiSama, 75);
assert('TC-03', 'Anti-Sama KKM (50 vs 60 vs 70 semua pasif)',
  clsAntiSama[0].nilaiAkhir === 75 &&
  clsAntiSama[1].nilaiAkhir > clsAntiSama[0].nilaiAkhir &&
  clsAntiSama[2].nilaiAkhir > clsAntiSama[1].nilaiAkhir &&
  clsAntiSama[3].nilaiAkhir > clsAntiSama[2].nilaiAkhir,
  `50/60/70/80 -> ${clsAntiSama.map(s => s.nilaiAkhir).join(' < ')}`
);

// TC-04: Batas Bawah KKM (0 -> >=75) & Batas Atas (100 -> <=98)
const clsExtreme = [
  { id: '1', tugas: 0, sts: 0, sas: 0, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'bolos malas' },
  { id: '2', tugas: 100, sts: 100, sas: 100, kehadiran: 'Tinggi', keaktifan: 'Tinggi', kerajinan: 'Tinggi', catatanGuru: 'aktif rajin unggul' }
];
api.runLocalScoring(clsExtreme, 75);
assert('TC-04', 'Batas Bawah (0 -> >=75) & Batas Atas (100 -> <=98)',
  clsExtreme[0].nilaiAkhir >= 75 && clsExtreme[1].nilaiAkhir <= 98,
  `0->${clsExtreme[0].nilaiAkhir}, 100->${clsExtreme[1].nilaiAkhir}`
);

// TC-05: Anti-Kesalip Perbatasan KKM (74 vs 75 vs 76 Non-Ak identik)
const clsBorder = [
  { id: '0', tugas: 50, sts: 50, sas: 50, kehadiran: 'Sedang', keaktifan: 'Sedang', kerajinan: 'Sedang', catatanGuru: '' },
  { id: '1', tugas: 74, sts: 74, sas: 74, kehadiran: 'Sedang', keaktifan: 'Sedang', kerajinan: 'Sedang', catatanGuru: '' },
  { id: '2', tugas: 75, sts: 75, sas: 75, kehadiran: 'Sedang', keaktifan: 'Sedang', kerajinan: 'Sedang', catatanGuru: '' },
  { id: '3', tugas: 76, sts: 76, sas: 76, kehadiran: 'Sedang', keaktifan: 'Sedang', kerajinan: 'Sedang', catatanGuru: '' }
];
api.runLocalScoring(clsBorder, 75);
assert('TC-05', 'Anti-Kesalip Perbatasan KKM (74 vs 75 vs 76)',
  clsBorder[1].nilaiAkhir <= clsBorder[2].nilaiAkhir && clsBorder[2].nilaiAkhir <= clsBorder[3].nilaiAkhir,
  `74->${clsBorder[1].nilaiAkhir}, 75->${clsBorder[2].nilaiAkhir}, 76->${clsBorder[3].nilaiAkhir}`
);

// TC-06: Diferensiasi Non-Akademik (Nilai sama 70: Rendah vs Tinggi)
const clsNonAk = [
  { id: '0', tugas: 50, sts: 50, sas: 50, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: '' },
  { id: '1', tugas: 70, sts: 70, sas: 70, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: '' },
  { id: '2', tugas: 70, sts: 70, sas: 70, kehadiran: 'Tinggi', keaktifan: 'Tinggi', kerajinan: 'Tinggi', catatanGuru: '' }
];
api.runLocalScoring(clsNonAk, 75);
assert('TC-06', 'Diferensiasi Non-Akademik (70 Rendah vs 70 Tinggi)',
  clsNonAk[2].nilaiAkhir > clsNonAk[1].nilaiAkhir,
  `Rendah=${clsNonAk[1].nilaiAkhir}, Tinggi=${clsNonAk[2].nilaiAkhir}`
);

// TC-07: Catatan Guru Opsional (OFF / 0% / ON 30%)
const fOff = { ...api.DEFAULT_FORMULA, useCatatanGuru: false };
const fZeroPct = { ...api.DEFAULT_FORMULA, useCatatanGuru: true, bobotCatatanPersen: 0 };
const catOff = api.getCatatanPoints('aktif rajin disiplin tepat waktu', fOff);
const catZero = api.getCatatanPoints('aktif rajin disiplin tepat waktu', fZeroPct);
const catOn = api.getCatatanPoints('aktif rajin disiplin tepat waktu', api.DEFAULT_FORMULA);
assert('TC-07', 'Catatan Guru Opsional (OFF / 0% / ON 30%)',
  catOff.pts === 0 && catZero.pts === 0 && catOn.pts === 1.4,
  `OFF=${catOff.pts}, 0%=${catZero.pts}, ON=${catOn.pts}`
);

// TC-08: Kelas Semua Tuntas (Tanpa Katrol Kurva)
const clsAllPass = [
  { id: '1', tugas: 78, sts: 78, sas: 78, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' },
  { id: '2', tugas: 85, sts: 85, sas: 85, kehadiran: 'Tinggi', keaktifan: 'Tinggi', kerajinan: 'Tinggi', catatanGuru: 'aktif rajin' }
];
api.runLocalScoring(clsAllPass, 75);
assert('TC-08', 'Kelas Semua Tuntas (Tanpa Katrol Kurva)',
  clsAllPass[0].nilaiAkhir === 78 && clsAllPass[1].nilaiAkhir === 91,
  `78->${clsAllPass[0].nilaiAkhir}, 85->${clsAllPass[1].nilaiAkhir}`
);

// TC-09: Hanya 1 Siswa < KKM (68 vs 76)
const clsSingleBelow = [
  { id: '1', tugas: 68, sts: 68, sas: 68, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' },
  { id: '2', tugas: 76, sts: 76, sas: 76, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' }
];
api.runLocalScoring(clsSingleBelow, 75);
assert('TC-09', 'Hanya 1 Siswa < KKM (68 vs 76)',
  clsSingleBelow[0].nilaiAkhir === 75 && clsSingleBelow[1].nilaiAkhir > clsSingleBelow[0].nilaiAkhir,
  `68->${clsSingleBelow[0].nilaiAkhir}, 76->${clsSingleBelow[1].nilaiAkhir}`
);

// TC-10: Normalisasi Level Excel (tinggi/rendah/kosong)
assert('TC-10', 'Normalisasi Level Excel (tinggi/rendah/kosong)',
  api.normalizeLevel('  tinggi ') === 'Tinggi' &&
  api.normalizeLevel('rendah') === 'Rendah' &&
  api.normalizeLevel('') === 'Sedang',
  'Tinggi / Rendah / Sedang OK'
);

// TC-11: Deteksi Kata Kunci Custom Guru
const st = api.getState();
st.keywords.positive.push('juara lomba');
st.keywords.negative.push('mengantuk');
assert('TC-11', 'Deteksi Kata Kunci Custom Guru',
  api.analyzeTeacherNote('Anaknya juara lomba kemarin').sentiment === 'positive' &&
  api.analyzeTeacherNote('Sering mengantuk di jam terakhir').sentiment === 'negative',
  'Custom pos & neg detected'
);

// TC-12: KKM Tinggi Mendekati CapMax (KKM=95, Cap=98)
const clsHighKkm = [
  { id: '1', tugas: 70, sts: 70, sas: 70, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' },
  { id: '2', tugas: 90, sts: 90, sas: 90, kehadiran: 'Sedang', keaktifan: 'Sedang', kerajinan: 'Sedang', catatanGuru: '' },
  { id: '3', tugas: 96, sts: 96, sas: 96, kehadiran: 'Tinggi', keaktifan: 'Tinggi', kerajinan: 'Tinggi', catatanGuru: 'aktif' }
];
api.runLocalScoring(clsHighKkm, 95);
assert('TC-12', 'KKM Tinggi Mendekati CapMax (KKM=95, Cap=98)',
  clsHighKkm.every(s => s.nilaiAkhir >= 95 && s.nilaiAkhir <= 98) &&
  clsHighKkm[0].nilaiAkhir <= clsHighKkm[1].nilaiAkhir &&
  clsHighKkm[1].nilaiAkhir <= clsHighKkm[2].nilaiAkhir,
  `70/90/96 -> ${clsHighKkm.map(s => s.nilaiAkhir).join(', ')}`
);

// TC-13: Defisit Kecil (73 vs 74 vs 75: dorongan menurun mulus)
const clsSmallDeficit = [
  { id: '1', tugas: 73, sts: 73, sas: 73, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' },
  { id: '2', tugas: 74, sts: 74, sas: 74, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' },
  { id: '3', tugas: 75, sts: 75, sas: 75, kehadiran: 'Rendah', keaktifan: 'Rendah', kerajinan: 'Rendah', catatanGuru: 'pasif' }
];
api.runLocalScoring(clsSmallDeficit, 75);
assert('TC-13', 'Defisit Kecil (73 vs 74 vs 75: dorongan menurun mulus)',
  clsSmallDeficit[0].skorAI >= clsSmallDeficit[1].skorAI &&
  clsSmallDeficit[1].skorAI >= clsSmallDeficit[2].skorAI &&
  clsSmallDeficit[2].nilaiAkhir >= clsSmallDeficit[1].nilaiAkhir,
  `73(+${clsSmallDeficit[0].skorAI})->${clsSmallDeficit[0].nilaiAkhir}, 74(+${clsSmallDeficit[1].skorAI})->${clsSmallDeficit[1].nilaiAkhir}, 75(+${clsSmallDeficit[2].skorAI})->${clsSmallDeficit[2].nilaiAkhir}`
);

// TC-14: Reset Nama Siswa di Kartu Statistik saat Pindah ke Kelas Kosong
elements['statMaxSub'].textContent = 'Taufik Hidayat';
elements['statMinSub'].textContent = 'Daffa Alfarizi';
api.renderStats([], 75);
assert('TC-14', 'Reset Sub-Label Statistik pada Kelas Kosong',
  elements['statMaxSub'].textContent === '-' && elements['statMinSub'].textContent === '-',
  `statMaxSub=${elements['statMaxSub'].textContent}, statMinSub=${elements['statMinSub'].textContent}`
);

results.forEach(r => console.log(`${r.status} | ${r.id} | ${r.name} | ${r.detail}`));
console.log(`\nSUMMARY: ${passed} PASSED, ${failed} FAILED`);
if (failed > 0) process.exit(1);
