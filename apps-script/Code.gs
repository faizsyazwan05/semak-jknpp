/**
 * SEMAK - Sistem Elektronik Maklumat Audit Kesihatan
 * Bahagian Perkhidmatan Kejuruteraan, JKN Pulau Pinang
 * Pelayan (Google Apps Script). Antara muka dalam Index.html.
 *
 * Persediaan kali pertama: jalankan fungsi setup() dari editor (Run). Ia mencipta Google Sheet
 * pangkalan data, folder Drive untuk gambar dan laporan, jenis audit PSH dan PSK, pustaka
 * penemuan, dan akaun Admin pertama. Kata laluan sementara Admin dipaparkan dalam Execution log.
 *
 * Nota keselamatan: hanya fungsi yang namanya BERAKHIR dengan "_" tersembunyi daripada
 * google.script.run. Semua fungsi dalaman mesti berakhir dengan "_".
 */

var APP_NAME = 'SEMAK';
var APP_PENUH = 'Sistem Elektronik Maklumat Audit Kesihatan';
var ORG_NAME = 'Bahagian Perkhidmatan Kejuruteraan Negeri, JKN Pulau Pinang';
var LAUNCHER_URL = 'https://faizsyazwan05.github.io/semak-jknpp/';
var SESSION_DAYS = 7;
var SESI_VERSI = 1;
var HASH_ROUNDS = 3000;
var CUBAAN_MAKS = 5, KUNCI_MINIT = 15;
var SAIZ_MAKS = 8 * 1024 * 1024;
var ROLES = ['Admin', 'Auditor', 'Pemantau'];

var TAB = {
  audit: 'Audit', penemuan: 'Penemuan', gambar: 'Gambar', jenis: 'Jenis_Audit',
  pustaka: 'Pustaka_Penemuan', pengguna: 'Senarai_Pengguna', tetapan: 'Tetapan', log: 'Log'
};
var AUDIT_COLS = ['ID', 'Jenis', 'Tajuk', 'Fasiliti', 'Daerah', 'Tarikh Mula', 'Tarikh Akhir', 'Skop', 'Status', 'Pasukan', 'Syor', 'Surat (JSON)', 'Dicipta Oleh', 'Dicipta', 'Dikemaskini', 'Folder ID', 'Laporan Doc ID', 'Surat Doc ID', 'Fasa (JSON)', 'Slaid ID', 'Borang ID', 'NCR Doc ID'];
var PEN_COLS = ['ID', 'Audit ID', 'Perkhidmatan', 'Lokasi', 'Kategori', 'Penemuan', 'Implikasi', 'Cadangan Pembaikan', 'Cadangan Deduction', 'Tema', 'Keutamaan', 'Status Tindakan', 'Pemeriksa', 'Emel', 'Dicipta (ms)', 'Dikemaskini', 'Rekod', 'Tarikh Siap'];
var GAMBAR_COLS = ['ID', 'Penemuan ID', 'Audit ID', 'File ID', 'Lakaran', 'Emel', 'Masa', 'Rekod'];
var JENIS_COLS = ['ID', 'Kod', 'Nama', 'Perkhidmatan', 'Kategori', 'Deduction', 'Syarikat', 'Alamat', 'UP', 'Kontrak', 'Wakil', 'SK', 'Aktif'];
var PUSTAKA_COLS = ['ID', 'Jenis', 'Perkhidmatan', 'Kategori', 'Penemuan', 'Implikasi', 'Cadangan Pembaikan', 'Cadangan Deduction', 'Tema', 'Kegunaan', 'Sumber'];
var USER_COLS = ['Emel', 'Nama', 'Peranan', 'Hash', 'Salt', 'Aktif', 'Dicipta', 'Jawatan', 'Lokasi'];
// Susunan lokasi pegawai (ikut senarai Maklumat Pegawai BPKj, JKNPP).
var LOKASI_PEGAWAI = ['JKN Pulau Pinang', 'Hospital Pulau Pinang', 'Hospital Seberang Jaya', 'Hospital Bukit Mertajam', 'Hospital Kepala Batas', 'Hospital Balik Pulau', 'Hospital Sungai Bakap', 'PKD Seberang Perai Utara', 'PKD Seberang Perai Tengah', 'PKD Seberang Perai Selatan', 'PKD Barat Daya', 'PKD Timur Laut'];
var TETAPAN_COLS = ['Kunci', 'Nilai'];
var LOG_COLS = ['Masa', 'Pengguna', 'Audit ID', 'Tindakan', 'Butiran'];

var TEMA = ['Kerosakan struktur, paip dan kemasan bangunan', 'Kebersihan dan pengurusan stor', 'Keselamatan elektrik, gas dan kebakaran', 'Pengendalian linen dan sisa', 'Penyelenggaraan, PPM dan kalibrasi aset', 'Dokumen, rekod dan sistem', 'Landskap dan kawasan luar', 'Lain-lain'];
var KEPALA_LALAI = 'KEMENTERIAN KESIHATAN MALAYSIA\nJABATAN KESIHATAN NEGERI PULAU PINANG\nJalan Residensi, 10450 Georgetown, Pulau Pinang\nTel: 604-217 5100   Laman sesawang: jknpenang.moh.gov.my   E-mel: jknpenang@moh.gov.my';
var JAWATAN_LALAI = 'Ketua Jurutera Negeri\nBahagian Perkhidmatan Kejuruteraan\nb.p. Pengarah Kesihatan Negeri\nJabatan Kesihatan Negeri Pulau Pinang';

var JENIS_LALAI = [
  {
    id: 'PSH', kod: 'PSH', nama: 'Perkhidmatan Sokongan Hospital (PSH)',
    servis: 'FEMS | Facility Engineering Maintenance Services (FEMS)\nBEMS | Biomedical Engineering Maintenance Services (BEMS)\nCLS | Cleansing Services (CLS)\nLLS | Linen and Laundry Services (LLS)\nHWMS | Healthcare Waste Management Services (HWMS)\nLOJI-LLS | Loji Pencucian Linen (Laundry)\nLOJI-HWMS | Loji Pelupusan Sisa Klinikal (Incinerator)\nDOK | Dokumen dan Rekod\nSP | Sustainable Program (SP)\nUMUM | Umum / Lain-lain',
    kategori: 'NCR\nTeguran\nPemerhatian\nGood Practice', deduction: 'Ya',
    syarikat: 'Edgenta Mediserve Sdn. Bhd.', alamat: '', up: 'Pengurus Hospital Support Services (HSS) {fasiliti}',
    kontrak: 'kontrak PSH', wakil: 'wakil daripada Jabatan ini, wakil {fasiliti} serta wakil daripada syarikat tuan',
    sk: 'Timbalan Pengarah Kesihatan Negeri (Perubatan)\nJabatan Kesihatan Negeri Pulau Pinang\n(untuk makluman)\n\nPengarah {fasiliti}\n(adalah diminta untuk memantau tindakan penambahbaikan yang perlu dilaksanakan oleh pihak kontraktor)\n\nKetua Unit Kejuruteraan\n{fasiliti}'
  },
  {
    id: 'PSK', kod: 'PSK', nama: 'Perkhidmatan Sokongan Klinik (PSK)',
    servis: 'CSIP | Clinic Specific Implementation Plan (CSIP)\nFEMS | Facility Engineering Maintenance Services (FEMS)\nCLS | Cleansing Services (CLS)\nCM | Corrective Maintenance (CM)\nDOK | Dokumen dan Rekod\nUMUM | Umum / Lain-lain',
    kategori: 'NCR\nTeguran\nPemerhatian\nGood Practice', deduction: 'Ya',
    syarikat: 'Harta Maintenance Sdn. Bhd.', alamat: '13 & 13A Eco Sky\nNo. 972, Batu 6 ½ Jalan Ipoh\n68100 Kuala Lumpur', up: 'Pengurus Fasiliti Pulau Pinang',
    kontrak: 'kontrak PSK Kitaran 3', wakil: 'wakil daripada Jabatan ini, wakil Pejabat Kesihatan Daerah {daerah}, wakil {fasiliti} serta wakil daripada syarikat tuan',
    sk: 'Timbalan Pengarah Kesihatan Negeri (Kesihatan Awam)\nJabatan Kesihatan Negeri Pulau Pinang\n(untuk makluman)\n\nPegawai Kesihatan Daerah\nPejabat Kesihatan Daerah {daerah}\n(adalah diminta untuk memantau tindakan penambahbaikan yang perlu dilaksanakan oleh pihak kontraktor)\n\nMedical Officer In Charge (MOIC) PSK\n{fasiliti}'
  }
];

/* ======================= WEB APP ======================= */

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle(APP_NAME + ' - ' + APP_PENUH)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setFaviconUrl(LAUNCHER_URL + 'favicon-32.png')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ======================= PERSEDIAAN ======================= */

function setup() {
  _hanyaEditor_();
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('SEMAK - Pangkalan Data Audit JKN Pulau Pinang');
  props.setProperty('SHEET_ID', ss.getId());

  _ensureTab_(ss, TAB.audit, AUDIT_COLS);
  _ensureTab_(ss, TAB.penemuan, PEN_COLS);
  _ensureTab_(ss, TAB.gambar, GAMBAR_COLS);
  var jenis = _ensureTab_(ss, TAB.jenis, JENIS_COLS);
  var pus = _ensureTab_(ss, TAB.pustaka, PUSTAKA_COLS);
  var users = _ensureTab_(ss, TAB.pengguna, USER_COLS);
  var tet = _ensureTab_(ss, TAB.tetapan, TETAPAN_COLS);
  _ensureTab_(ss, TAB.log, LOG_COLS);
  var first = ss.getSheetByName('Sheet1') || ss.getSheetByName('Helaian1');
  if (first && ss.getSheets().length > 1) ss.deleteSheet(first);

  if (jenis.getLastRow() < 2) {
    JENIS_LALAI.forEach(function (t) {
      jenis.appendRow(_baris_([t.id, t.kod, t.nama, t.servis, t.kategori, t.deduction, t.syarikat, t.alamat, t.up, t.kontrak, t.wakil, t.sk, 'Ya']));
    });
  }
  if (pus.getLastRow() < 2 && typeof _pustakaLalai_ === 'function') {
    var rows = _pustakaLalai_().map(function (p, i) {
      return _baris_(['P' + (i + 1), p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], 0, p[8] || 'Lalai']);
    });
    pus.getRange(2, 1, rows.length, PUSTAKA_COLS.length).setValues(rows);
  }
  if (tet.getLastRow() < 2) {
    tet.getRange(2, 1, 3, 2).setValues([['kepala', KEPALA_LALAI], ['jawatan', JAWATAN_LALAI], ['nama', '']]);
  }
  _folderAkar_();

  var msg = 'Sheet: ' + ss.getUrl() + '\nFolder Drive: ' + _folderAkar_().getUrl();
  if (users.getLastRow() < 2) {
    var temp = _tempPassword_();
    var adminEmel = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
    _addUserRow_(users, adminEmel, 'Pentadbir Sistem', 'Admin', temp, '');
    msg += '\nAkaun Admin: ' + adminEmel + '\nKata laluan sementara: ' + temp + '\n(Atau log masuk terus dengan akaun Google MOH.)';
  }
  Logger.log(msg);
  return msg;
}

function _ensureTab_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#0B3B3C').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}
function _ss_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Sistem belum disediakan. Jalankan setup() dari editor Apps Script.');
  return SpreadsheetApp.openById(id);
}
function _tab_(name) { return _ss_().getSheetByName(name); }
function _now_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'); }
function _folderAkar_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('FOLDER_ID'), f = null;
  if (id) { try { f = DriveApp.getFolderById(id); } catch (e) { f = null; } }
  if (!f) { f = DriveApp.createFolder('SEMAK - Fail Audit JKN Pulau Pinang'); props.setProperty('FOLDER_ID', f.getId()); }
  return f;
}
function _folderSub_(nama) {
  var akar = _folderAkar_(), it = akar.getFoldersByName(nama);
  return it.hasNext() ? it.next() : akar.createFolder(nama);
}

/* ======================= KESELAMATAN ======================= */

function _hanyaEditor_() {
  var a = '', e = '';
  try { a = String(Session.getActiveUser().getEmail() || '').toLowerCase(); } catch (x) {}
  try { e = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (x) {}
  if (a !== e) throw new Error('Fungsi ini hanya boleh dijalankan daripada editor Apps Script.');
}
function _hash_(pass, salt) {
  var v = salt + '|' + pass;
  for (var i = 0; i < HASH_ROUNDS; i++) {
    v = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v + salt, Utilities.Charset.UTF_8));
  }
  return v;
}
function _randomToken_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function _tempPassword_() {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789', out = '';
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid());
  for (var i = 0; i < 10; i++) out += chars.charAt((bytes[i] + 128) % chars.length);
  return out;
}
function _addUserRow_(sh, emel, nama, peranan, pass, jawatan, lokasi) {
  var salt = pass ? Utilities.getUuid() : '';
  sh.appendRow(_baris_([String(emel).trim().toLowerCase(), nama, peranan, pass ? _hash_(pass, salt) : '', salt, 'Ya', _now_(), jawatan || '', lokasi || '']));
}
function _findUser_(emel) {
  var v = _tab_(TAB.pengguna).getDataRange().getValues();
  emel = String(emel || '').trim().toLowerCase();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim().toLowerCase() === emel) {
      return { row: i + 1, emel: emel, nama: String(v[i][1]), peranan: String(v[i][2]).trim(), hash: String(v[i][3]), salt: String(v[i][4]), aktif: String(v[i][5]).trim() !== 'Tidak', jawatan: String(v[i][7] || '') };
    }
  }
  return null;
}
function _findUserCached_(emel) {
  var cache = CacheService.getScriptCache(), key = 'u_' + emel, raw = cache.get(key);
  if (raw) return JSON.parse(raw);
  var u = _findUser_(emel);
  if (u) { u.adaKataLaluan = !!u.salt; delete u.hash; delete u.salt; cache.put(key, JSON.stringify(u), 600); }
  return u;
}
function _clearUserCache_(emel) { CacheService.getScriptCache().remove('u_' + String(emel).toLowerCase()); }

function _session_(token) {
  if (!token) throw new Error('SESI_TAMAT');
  var cache = CacheService.getScriptCache(), props = PropertiesService.getScriptProperties();
  var raw = cache.get('s_' + token) || props.getProperty('s_' + token);
  if (!raw) throw new Error('SESI_TAMAT');
  var s = JSON.parse(raw);
  if (s.exp < Date.now() || s.v !== SESI_VERSI) { props.deleteProperty('s_' + token); cache.remove('s_' + token); throw new Error('SESI_TAMAT'); }
  cache.put('s_' + token, raw, 21600);
  var u = _findUserCached_(s.emel);
  if (!u || !u.aktif) throw new Error('SESI_TAMAT');
  return u;
}
function _bolehTulis_(u) { if (u.peranan === 'Pemantau') throw new Error('Akaun Pemantau hanya boleh melihat.'); }
function _hanyaAdmin_(u) { if (u.peranan !== 'Admin') throw new Error('Hanya Admin boleh membuat perubahan ini.'); }

function login(emel, pass) {
  var cache = CacheService.getScriptCache(), kunciK = 'gagal_' + String(emel || '').trim().toLowerCase();
  var gagal = +(cache.get(kunciK) || 0);
  if (gagal >= CUBAAN_MAKS) return { ok: false, message: 'Terlalu banyak cubaan gagal. Cuba lagi selepas ' + KUNCI_MINIT + ' minit, atau log masuk dengan akaun Google MOH.' };
  var u = _findUser_(emel);
  if (u && u.aktif && !u.salt) { Utilities.sleep(600); return { ok: false, message: 'Akaun ini belum ada kata laluan. Guna butang "Log masuk dengan akaun Google MOH", atau minta Admin jana kata laluan.' }; }
  if (!u || !u.aktif || _hash_(String(pass || ''), u.salt) !== u.hash) {
    Utilities.sleep(600); cache.put(kunciK, String(gagal + 1), KUNCI_MINIT * 60);
    return { ok: false, message: 'Emel atau kata laluan tidak sah.' };
  }
  cache.remove(kunciK);
  return _issueToken_(u, 'Log masuk');
}
function autoLogin() {
  var emel = '';
  try { emel = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) {}
  if (!emel) return { ok: false, message: 'Akaun Google anda tidak dapat dikenal pasti. Log masuk dengan emel dan kata laluan (minta daripada pentadbir sistem).' };
  var u = _findUser_(emel);
  if (!u || !u.aktif) return { ok: false, emel: emel, message: 'Akaun ' + emel + ' belum didaftarkan dalam SEMAK. Hubungi Admin.' };
  return _issueToken_(u, 'Log masuk (Google)');
}
function _issueToken_(u, tindakan) {
  var token = _randomToken_();
  var raw = JSON.stringify({ emel: u.emel, exp: Date.now() + SESSION_DAYS * 86400000, v: SESI_VERSI });
  var props = PropertiesService.getScriptProperties();
  _purgeSessions_(props);
  props.setProperty('s_' + token, raw);
  CacheService.getScriptCache().put('s_' + token, raw, 21600);
  _log_(u.emel, '', tindakan, '');
  return { ok: true, token: token };
}
function _purgeSessions_(props) {
  var all = props.getProperties(), now = Date.now();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('s_') === 0) { try { if (JSON.parse(all[k]).exp < now) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); } }
  });
}
function logout(token) {
  PropertiesService.getScriptProperties().deleteProperty('s_' + token);
  CacheService.getScriptCache().remove('s_' + token);
  return { ok: true };
}
function changePassword(token, oldPass, newPass) {
  try {
    var me = _session_(token), u = _findUser_(me.emel);
    if (u.salt && _hash_(String(oldPass || ''), u.salt) !== u.hash) return { ok: false, message: 'Kata laluan semasa tidak betul.' };
    if (String(newPass || '').length < 8) return { ok: false, message: 'Kata laluan baharu mesti sekurang-kurangnya 8 aksara.' };
    var salt = Utilities.getUuid();
    _tab_(TAB.pengguna).getRange(u.row, 4, 1, 2).setValues([[_hash_(newPass, salt), salt]]);
    _clearUserCache_(me.emel);
    _log_(me.emel, '', 'Tukar kata laluan', '');
    return { ok: true, message: 'Kata laluan berjaya ditukar.' };
  } catch (e) { return _err_(e); }
}

/* ======================= UTILITI ======================= */

function _txt_(v) {
  if (typeof v !== 'string' || !v) return v;
  if (/^[=+\-@]/.test(v) || /^\d{1,2}\/\d{1,2}\/\d{4}/.test(v) || /^\d{4}-\d{2}(-\d{2})?$/.test(v)) return "'" + v;
  return v;
}
function _baris_(row) { return row.map(_txt_); }
function _s_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return v == null ? '' : String(v);
}
function _id_(h) { return h + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function _kunci_(fn) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); return fn(); }
  catch (e) { return _err_(e); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}
function _log_(emel, auditId, tindakan, butiran) {
  try { _tab_(TAB.log).appendRow(_baris_([_now_(), emel, auditId, tindakan, String(butiran || '').slice(0, 300)])); } catch (e) {}
}
function _err_(e) {
  var m = String(e && e.message || e);
  if (m.indexOf('SESI_TAMAT') >= 0) return { ok: false, expired: true, message: 'Sesi tamat. Sila log masuk semula.' };
  return { ok: false, message: m };
}
function _rows_(tab) {
  var sh = _tab_(tab), v = sh.getDataRange().getValues(), h = v.shift();
  return v.map(function (r, i) { var o = { _row: i + 2 }; h.forEach(function (k, c) { o[k] = r[c]; }); return o; });
}
function _cariBaris_(tab, id) {
  var sh = _tab_(tab), n = sh.getLastRow();
  if (n < 2) return 0;
  var ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
function _tetapan_() {
  var o = {};
  _rows_(TAB.tetapan).forEach(function (r) { o[String(r.Kunci)] = _s_(r.Nilai); });
  return o;
}

/* ======================= DATA: BACA ======================= */

function _jenisSemua_() {
  return _rows_(TAB.jenis).filter(function (r) { return String(r.Aktif) !== 'Tidak'; }).map(function (r) {
    return { id: _s_(r.ID), kod: _s_(r.Kod), nama: _s_(r.Nama), servis: _s_(r.Perkhidmatan), kategori: _s_(r.Kategori), deduction: _s_(r.Deduction) !== 'Tidak',
      syarikat: _s_(r.Syarikat), alamat: _s_(r.Alamat), up: _s_(r.UP), kontrak: _s_(r.Kontrak), wakil: _s_(r.Wakil), sk: _s_(r.SK) };
  });
}
function _auditObj_(r) {
  var surat = {}; try { surat = JSON.parse(_s_(r['Surat (JSON)']) || '{}'); } catch (e) {}
  var fasa = {}; try { fasa = JSON.parse(_s_(r['Fasa (JSON)']) || '{}'); } catch (e) {}
  return { id: _s_(r.ID), jenis: _s_(r.Jenis), tajuk: _s_(r.Tajuk), fasiliti: _s_(r.Fasiliti), daerah: _s_(r.Daerah),
    tarikhMula: _s_(r['Tarikh Mula']), tarikhAkhir: _s_(r['Tarikh Akhir']), skop: _s_(r.Skop).split(',').map(function (s) { return s.trim(); }).filter(String),
    status: _s_(r.Status) || 'Aktif', pasukan: _s_(r.Pasukan), syor: _s_(r.Syor), surat: surat, olehEmel: _s_(r['Dicipta Oleh']),
    dicipta: _s_(r.Dicipta), dikemaskini: _s_(r.Dikemaskini), folderId: _s_(r['Folder ID']), laporanDocId: _s_(r['Laporan Doc ID']), suratDocId: _s_(r['Surat Doc ID']),
    fasa: fasa, slaidId: _s_(r['Slaid ID']), borangId: _s_(r['Borang ID']), ncrDocId: _s_(r['NCR Doc ID']) };
}
function _penObj_(r) {
  return { id: _s_(r.ID), auditId: _s_(r['Audit ID']), perkhidmatan: _s_(r.Perkhidmatan), lokasi: _s_(r.Lokasi), kategori: _s_(r.Kategori),
    penemuan: _s_(r.Penemuan), implikasi: _s_(r.Implikasi), cadangan: _s_(r['Cadangan Pembaikan']), deduction: _s_(r['Cadangan Deduction']),
    tema: _s_(r.Tema), keutamaan: _s_(r.Keutamaan) === 'Ya', status: _s_(r['Status Tindakan']) || 'Terbuka', auditor: _s_(r.Pemeriksa),
    emel: _s_(r.Emel), createdAt: +r['Dicipta (ms)'] || 0, dikemaskini: _s_(r.Dikemaskini), rekod: _s_(r.Rekod), tarikhSiap: _s_(r['Tarikh Siap']) };
}
function _penemuanAudit_(auditId) {
  return _rows_(TAB.penemuan).filter(function (r) { return _s_(r['Audit ID']) === auditId && _s_(r.Rekod) !== 'Dipadam'; }).map(_penObj_);
}
function _gambarAudit_(auditId) {
  return _rows_(TAB.gambar).filter(function (r) { return _s_(r['Audit ID']) === auditId && _s_(r.Rekod) !== 'Dipadam'; })
    .map(function (r) { return { id: _s_(r.ID), penemuanId: _s_(r['Penemuan ID']), fileId: _s_(r['File ID']), lakaran: _s_(r.Lakaran) }; });
}
function _ringkasSemua_() {
  var out = {};
  _rows_(TAB.penemuan).forEach(function (r) {
    if (_s_(r.Rekod) === 'Dipadam') return;
    var a = _s_(r['Audit ID']), k = _s_(r.Kategori), o = out[a] || (out[a] = { ncr: 0, teg: 0, good: 0, jum: 0, selesai: 0, ncrBuka: 0, siapAkhir: '' });
    if (_isGood_(k)) o.good++;
    else {
      o.jum++; var sel = _s_(r['Status Tindakan']) === 'Selesai';
      if (_isNcr_(k)) { o.ncr++; if (!sel) o.ncrBuka++; } else o.teg++;
      if (sel) { o.selesai++; var ts = _s_(r['Tarikh Siap']); if (ts > o.siapAkhir) o.siapAkhir = ts; }
    }
  });
  return out;
}
function _isNcr_(k) { return /ncr|tidak patuh/i.test(k); }
function _isGood_(k) { return /good|amalan baik/i.test(k); }

function getBootstrap(token) {
  try {
    var u = _session_(token);
    _skema_();
    var ring = _ringkasSemua_();
    var audits = _rows_(TAB.audit).filter(function (r) { return _s_(r.Status) !== 'Dipadam'; }).map(function (r) {
      var a = _auditObj_(r); a.ringkasan = ring[a.id] || { ncr: 0, teg: 0, good: 0, jum: 0, selesai: 0, ncrBuka: 0, siapAkhir: '' }; return a;
    });
    var tet = _tetapan_();
    var out = { ok: true, user: { emel: u.emel, nama: u.nama, peranan: u.peranan, jawatan: u.jawatan, adaKataLaluan: u.adaKataLaluan },
      app: { nama: APP_NAME, penuh: APP_PENUH, org: ORG_NAME, launcher: LAUNCHER_URL, lokasi: LOKASI_PEGAWAI }, tema: TEMA,
      jenis: _jenisSemua_(), audits: audits,
      tetapan: { nama: tet.nama || '', jawatan: tet.jawatan || JAWATAN_LALAI, kepala: tet.kepala || KEPALA_LALAI,
        adaTandatangan: !!tet.tandatanganId, adaCop: !!tet.copId, adaLogo: !!tet.logoId,
        lakaranTandatangan: tet.lakaranTandatangan || '', lakaranCop: tet.lakaranCop || '', lakaranLogo: tet.lakaranLogo || '',
        peringatan: tet.peringatan === 'Ya' },
      saya: { lakaranTandatangan: tet['tandatanganLak:' + u.emel] || '', lakaranCop: tet['copLak:' + u.emel] || '' },
      kenalan: _kenalan_(),
      pustaka: _pustakaSemua_() };
    if (u.peranan === 'Admin') out.pengguna = _penggunaSemua_();
    return out;
  } catch (e) { return _err_(e); }
}
function getAudit(token, id) {
  try {
    _session_(token);
    var r = _rows_(TAB.audit).filter(function (x) { return _s_(x.ID) === id && _s_(x.Status) !== 'Dipadam'; })[0];
    if (!r) return { ok: false, message: 'Audit tidak dijumpai.' };
    var a = _auditObj_(r), F = _penemuanAudit_(id), G = _gambarAudit_(id);
    F.forEach(function (f) { f.gambar = G.filter(function (g) { return g.penemuanId === f.id; }).map(function (g) { return { id: g.id, t: g.lakaran }; }); });
    var t = _jenis_(a.jenis);
    var M = _model_(a, F, t);
    return { ok: true, audit: a, penemuan: M.all, model: _modelRingkas_(M), surat: _suratData_(a, t, M) };
  } catch (e) { return _err_(e); }
}
function getGambar(token, id) {
  try {
    _session_(token);
    var r = _rows_(TAB.gambar).filter(function (x) { return _s_(x.ID) === id; })[0];
    if (!r) return { ok: false, message: 'Gambar tidak dijumpai.' };
    var b = DriveApp.getFileById(_s_(r['File ID'])).getBlob();
    return { ok: true, mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
  } catch (e) { return _err_(e); }
}

/* ======================= DATA: AUDIT ======================= */

function saveAudit(token, d) {
  return _kunci_(function () {
    var u = _session_(token); _bolehTulis_(u);
    if (!String(d.fasiliti || '').trim()) return { ok: false, message: 'Sila isi nama fasiliti.' };
    if (!_jenis_(d.jenis, true)) return { ok: false, message: 'Jenis audit tidak sah.' };
    var sh = _tab_(TAB.audit), row = d.id ? _cariBaris_(TAB.audit, d.id) : 0;
    var skop = (d.skop || []).join(', ');
    if (row) {
      sh.getRange(row, 2, 1, 7).setValues([_baris_([d.jenis, d.tajuk || '', d.fasiliti.trim(), d.daerah || '', d.tarikhMula || '', d.tarikhAkhir || d.tarikhMula || '', skop])]);
      sh.getRange(row, 15).setValue(_now_());
      _log_(u.emel, d.id, 'Kemaskini audit', d.fasiliti);
      return { ok: true, id: d.id };
    }
    var id = _id_('A');
    sh.appendRow(_baris_([id, d.jenis, d.tajuk || '', d.fasiliti.trim(), d.daerah || '', d.tarikhMula || '', d.tarikhAkhir || d.tarikhMula || '', skop, 'Aktif', '', '', '{}', u.emel, _now_(), _now_(), '', '', '']));
    _log_(u.emel, id, 'Cipta audit', d.fasiliti);
    return { ok: true, id: id };
  });
}
// Medan teks panjang audit: pasukan, syor, surat (JSON), status.
function saveAuditMedan(token, id, medan, nilai) {
  return _kunci_(function () {
    var u = _session_(token); _bolehTulis_(u);
    var col = { pasukan: 10, syor: 11, surat: 12, status: 9, fasa: 19 }[medan];
    if (!col) return { ok: false, message: 'Medan tidak sah.' };
    var row = _cariBaris_(TAB.audit, id); if (!row) return { ok: false, message: 'Audit tidak dijumpai.' };
    if (medan === 'fasa') return _simpanFasa_(row, nilai, u);
    var v = medan === 'surat' ? JSON.stringify(nilai || {}) : String(nilai || '');
    if (medan === 'status' && ['Aktif', 'Selesai'].indexOf(v) < 0) return { ok: false, message: 'Status tidak sah.' };
    var sh = _tab_(TAB.audit);
    sh.getRange(row, col).setValue(medan === 'surat' ? v : _txt_(v));
    sh.getRange(row, 15).setValue(_now_());
    return { ok: true };
  });
}
function deleteAudit(token, id) {
  return _kunci_(function () {
    var u = _session_(token), row = _cariBaris_(TAB.audit, id);
    if (!row) return { ok: false, message: 'Audit tidak dijumpai.' };
    var oleh = String(_tab_(TAB.audit).getRange(row, 13).getValue()).toLowerCase();
    if (u.peranan !== 'Admin' && oleh !== u.emel) return { ok: false, message: 'Hanya pencipta audit atau Admin boleh memadam audit ini.' };
    _tab_(TAB.audit).getRange(row, 9).setValue('Dipadam');
    _log_(u.emel, id, 'Padam audit', '');
    return { ok: true };
  });
}

/* ======================= DATA: PENEMUAN ======================= */

function savePenemuan(token, d) {
  return _kunci_(function () {
    var u = _session_(token); _bolehTulis_(u);
    if (!_cariBaris_(TAB.audit, d.auditId)) return { ok: false, message: 'Audit tidak dijumpai.' };
    if (!String(d.penemuan || '').trim()) return { ok: false, message: 'Sila isi penemuan.' };
    var sh = _tab_(TAB.penemuan), row = d.id ? _cariBaris_(TAB.penemuan, d.id) : 0;
    var tema = TEMA.indexOf(d.tema) >= 0 ? d.tema : _temaAuto_(d);
    var vals = [d.perkhidmatan || '', String(d.lokasi || '').trim(), d.kategori || 'NCR', String(d.penemuan).trim(), String(d.implikasi || '').trim(),
      String(d.cadangan || '').trim(), String(d.deduction || '').trim(), tema, d.keutamaan ? 'Ya' : '', d.status === 'Selesai' ? 'Selesai' : 'Terbuka'];
    var id = d.id;
    if (row) {
      var emel = String(sh.getRange(row, 14).getValue()).toLowerCase();
      if (u.peranan !== 'Admin' && emel !== u.emel && !_ketuaAudit_(u, d.auditId)) return { ok: false, message: 'Hanya pemeriksa yang merekod, pencipta audit atau Admin boleh mengubah penemuan ini.' };
      sh.getRange(row, 3, 1, vals.length).setValues([_baris_(vals)]);
      sh.getRange(row, 16).setValue(_now_());
    } else {
      id = _id_('F');
      sh.appendRow(_baris_([id, d.auditId].concat(vals).concat([d.auditor || u.nama, u.emel, Date.now(), _now_(), 'Aktif'])));
    }
    // Gambar baharu (sudah dimuat naik melalui uploadGambar dengan penemuanId sementara) dipautkan ke penemuan ini.
    if (d.gambarBaru && d.gambarBaru.length) _pautGambar_(d.gambarBaru, id, d.auditId);
    if (d.gambarBuang && d.gambarBuang.length) _buangGambar_(d.gambarBuang, u);
    _belajar_(d, tema, u);
    _log_(u.emel, d.auditId, row ? 'Kemaskini penemuan' : 'Tambah penemuan', String(d.penemuan).slice(0, 80));
    return { ok: true, id: id };
  });
}
function setStatusPenemuan(token, id, status) {
  return _kunci_(function () {
    var u = _session_(token); _bolehTulis_(u);
    var row = _cariBaris_(TAB.penemuan, id); if (!row) return { ok: false, message: 'Penemuan tidak dijumpai.' };
    _tab_(TAB.penemuan).getRange(row, 12).setValue(status === 'Selesai' ? 'Selesai' : 'Terbuka');
    _tab_(TAB.penemuan).getRange(row, 16).setValue(_now_());
    _tab_(TAB.penemuan).getRange(row, 18).setValue(status === 'Selesai' ? _txt_(_hariIni_()) : '');
    return { ok: true };
  });
}
function deletePenemuan(token, id) {
  return _kunci_(function () {
    var u = _session_(token); _bolehTulis_(u);
    var sh = _tab_(TAB.penemuan), row = _cariBaris_(TAB.penemuan, id); if (!row) return { ok: false, message: 'Penemuan tidak dijumpai.' };
    var emel = String(sh.getRange(row, 14).getValue()).toLowerCase(), auditId = String(sh.getRange(row, 2).getValue());
    if (u.peranan !== 'Admin' && emel !== u.emel && !_ketuaAudit_(u, auditId)) return { ok: false, message: 'Hanya pemeriksa yang merekod, pencipta audit atau Admin boleh memadam penemuan ini.' };
    sh.getRange(row, 17).setValue('Dipadam');
    var G = _gambarAudit_(auditId).filter(function (g) { return g.penemuanId === id; }).map(function (g) { return g.id; });
    _buangGambar_(G, u);
    _log_(u.emel, auditId, 'Padam penemuan', id);
    return { ok: true };
  });
}
function _ketuaAudit_(u, auditId) {
  var row = _cariBaris_(TAB.audit, auditId);
  return row && String(_tab_(TAB.audit).getRange(row, 13).getValue()).toLowerCase() === u.emel;
}
function _temaAuto_(v) {
  var s = (String(v.penemuan || '') + ' ' + String(v.cadangan || '')).toLowerCase();
  var R = [[/ppm|kalibrasi|calibrat|pelekat|sticker|penyelenggaraan|maintenance|aset|t&c/, 4], [/dokumen|rekod|fail|checklist|senarai semak|asis|laporan|lesen|sijil|csip|work order/, 5],
    [/elektrik|electric|gas|silinder|kebakaran|pemadam|alarm|panel|wiring|pendawaian|suis|extension|kilat/, 2], [/linen|sisa|waste|tong|sampah|dobi|laundry/, 3],
    [/kotor|habuk|berdebu|bersih|sawang|lumut|kulat|stor|lipas|tandas|bucu|exhaust/, 1], [/pokok|rumput|landskap|pagar|kawasan luar|longkang luar/, 6],
    [/paip|bocor|retak|siling|dinding|cat|karat|railing|bumbung|lantai|tingkap|struktur|kalis air|jeriji/, 0]];
  var p = String(v.penemuan || '').toLowerCase();
  for (var i = 0; i < R.length; i++) if (R[i][0].test(p)) return TEMA[R[i][1]];
  for (var j = 0; j < R.length; j++) if (R[j][0].test(s)) return TEMA[R[j][1]];
  return TEMA[7];
}

/* ======================= GAMBAR ======================= */

// d: { auditId, data (base64 JPEG), lakaran (dataURL kecil), nama }
function uploadGambar(token, d) {
  try {
    var u = _session_(token); _bolehTulis_(u);
    var arow = _cariBaris_(TAB.audit, d.auditId); if (!arow) return { ok: false, message: 'Audit tidak dijumpai.' };
    var lak = String(d.lakaran || '');
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(lak) || lak.length > 45000) return { ok: false, message: 'Lakaran gambar tidak sah.' };
    var bytes = Utilities.base64Decode(String(d.data || ''));
    if (!bytes.length) return { ok: false, message: 'Gambar kosong.' };
    if (bytes.length > SAIZ_MAKS) return { ok: false, message: 'Gambar melebihi 8 MB.' };
    var folder = _folderAudit_(d.auditId, arow);
    var f = folder.createFile(Utilities.newBlob(bytes, d.mime || 'image/jpeg', String(d.nama || 'gambar.jpg').replace(/[\\\/:*?"<>|\r\n]+/g, '_').slice(0, 120)));
    var id = _id_('G');
    _tab_(TAB.gambar).appendRow(_baris_([id, '', d.auditId, f.getId(), lak, u.emel, _now_(), 'Menunggu']));
    return { ok: true, id: id };
  } catch (e) { return _err_(e); }
}
function simpanLakaran(token, id, lak) {
  try {
    var u = _session_(token); _bolehTulis_(u);
    lak = String(lak || '');
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(lak) || lak.length > 45000) return { ok: false, message: 'Lakaran tidak sah.' };
    var sh = _tab_(TAB.gambar), n = sh.getLastRow(); if (n < 2) return { ok: false };
    var ids = sh.getRange(2, 1, n - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) {
      if (!String(sh.getRange(i + 2, 5).getValue())) sh.getRange(i + 2, 5).setValue(lak);
      return { ok: true };
    }
    return { ok: false, message: 'Gambar tidak dijumpai.' };
  } catch (e) { return _err_(e); }
}
function _folderAudit_(auditId, row) {
  var sh = _tab_(TAB.audit), fid = String(sh.getRange(row, 16).getValue() || '');
  if (fid) { try { return DriveApp.getFolderById(fid); } catch (e) {} }
  var nama = auditId + ' - ' + String(sh.getRange(row, 4).getValue() || '').slice(0, 80);
  var f = _folderSub_('Audit').createFolder(nama);
  sh.getRange(row, 16).setValue(f.getId());
  return f;
}
function _pautGambar_(ids, penemuanId, auditId) {
  var sh = _tab_(TAB.gambar), n = sh.getLastRow(); if (n < 2) return;
  var v = sh.getRange(2, 1, n - 1, 8).getValues();
  v.forEach(function (r, i) {
    if (ids.indexOf(String(r[0])) >= 0 && String(r[2]) === auditId) { sh.getRange(i + 2, 2).setValue(penemuanId); sh.getRange(i + 2, 8).setValue('Aktif'); }
  });
}
function _buangGambar_(ids, u) {
  if (!ids || !ids.length) return;
  var sh = _tab_(TAB.gambar), n = sh.getLastRow(); if (n < 2) return;
  var v = sh.getRange(2, 1, n - 1, 8).getValues();
  v.forEach(function (r, i) {
    if (ids.indexOf(String(r[0])) < 0) return;
    sh.getRange(i + 2, 8).setValue('Dipadam');
    try { DriveApp.getFileById(String(r[3])).setTrashed(true); } catch (e) {}
  });
}
function buangGambarSementara(token, ids) {
  try { var u = _session_(token); _buangGambar_(ids || [], u); return { ok: true }; } catch (e) { return _err_(e); }
}

/* ======================= PUSTAKA PENEMUAN ======================= */

function _pustakaSemua_() {
  return _rows_(TAB.pustaka).map(function (r) {
    return { id: _s_(r.ID), jenis: _s_(r.Jenis), servis: _s_(r.Perkhidmatan), kategori: _s_(r.Kategori), penemuan: _s_(r.Penemuan), implikasi: _s_(r.Implikasi),
      cadangan: _s_(r['Cadangan Pembaikan']), deduction: _s_(r['Cadangan Deduction']), tema: _s_(r.Tema), n: +r.Kegunaan || 0 };
  });
}
// Setiap penemuan yang lengkap (ada implikasi dan cadangan) disimpan ke pustaka supaya boleh diguna semula.
function _belajar_(d, tema, u) {
  try {
    if (!d.implikasi || !d.cadangan) return;
    var a = _cariBaris_(TAB.audit, d.auditId), jenis = a ? String(_tab_(TAB.audit).getRange(a, 2).getValue()) : '';
    var key = String(d.penemuan).trim().toLowerCase();
    var sh = _tab_(TAB.pustaka), n = sh.getLastRow();
    if (n >= 2) {
      var v = sh.getRange(2, 1, n - 1, 10).getValues();
      for (var i = 0; i < v.length; i++) {
        if (String(v[i][4]).trim().toLowerCase() === key) { sh.getRange(i + 2, 10).setValue((+v[i][9] || 0) + 1); return; }
      }
    }
    if (d.dariPustaka) {
      var vv = n >= 2 ? sh.getRange(2, 1, n - 1, 10).getValues() : [];
      for (var j = 0; j < vv.length; j++) if (String(vv[j][0]) === d.dariPustaka) { sh.getRange(j + 2, 10).setValue((+vv[j][9] || 0) + 1); break; }
    }
    sh.appendRow(_baris_([_id_('P'), jenis, d.perkhidmatan || '', d.kategori || '', String(d.penemuan).trim(), String(d.implikasi).trim(), String(d.cadangan).trim(), String(d.deduction || '').trim(), tema, 1, u.emel]));
  } catch (e) {}
}
function deletePustaka(token, id) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    var row = _cariBaris_(TAB.pustaka, id); if (!row) return { ok: false, message: 'Tidak dijumpai.' };
    _tab_(TAB.pustaka).deleteRow(row);
    return { ok: true };
  });
}

/* ======================= JENIS AUDIT ======================= */

function _jenis_(id, ketat) {
  var all = _jenisSemua_();
  for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
  return ketat ? null : all[0];
}
function saveJenis(token, d) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    if (!String(d.kod || '').trim() || !String(d.nama || '').trim()) return { ok: false, message: 'Isi kod dan nama.' };
    if (!String(d.servis || '').trim()) return { ok: false, message: 'Isi sekurang-kurangnya satu perkhidmatan.' };
    var id = d.id || String(d.kod).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
    var sh = _tab_(TAB.jenis), row = _cariBaris_(TAB.jenis, id);
    if (!d.id && row) return { ok: false, message: 'Kod ini sudah digunakan.' };
    var vals = _baris_([id, d.kod.trim(), d.nama.trim(), d.servis, d.kategori || 'NCR\nTeguran\nPemerhatian\nGood Practice', d.deduction ? 'Ya' : 'Tidak', d.syarikat || '', d.alamat || '', d.up || '', d.kontrak || '', d.wakil || '', d.sk || '', 'Ya']);
    if (row) sh.getRange(row, 1, 1, vals.length).setValues([vals]); else sh.appendRow(vals);
    _log_(u.emel, '', row ? 'Kemaskini jenis audit' : 'Tambah jenis audit', d.kod);
    return { ok: true, id: id };
  });
}
function deleteJenis(token, id) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    if (id === 'PSH' || id === 'PSK') return { ok: false, message: 'Jenis asas tidak boleh dipadam.' };
    var row = _cariBaris_(TAB.jenis, id); if (!row) return { ok: false, message: 'Tidak dijumpai.' };
    _tab_(TAB.jenis).getRange(row, 13).setValue('Tidak');
    return { ok: true };
  });
}

/* ======================= TETAPAN (cop, tandatangan) ======================= */

function saveTetapan(token, d) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    var izin = ['nama', 'jawatan', 'kepala'];
    Object.keys(d || {}).forEach(function (k) { if (izin.indexOf(k) >= 0) _setTetapan_(k, String(d[k] || '')); });
    return { ok: true };
  });
}
// jenis: tandatangan | cop | logo. data = base64 PNG/JPEG, lakaran = dataURL kecil untuk paparan.
function uploadTetapanGambar(token, jenis, d) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    if (['tandatangan', 'cop', 'logo'].indexOf(jenis) < 0) return { ok: false, message: 'Jenis tidak sah.' };
    var tet = _tetapan_(), lama = tet[jenis + 'Id'];
    if (!d) { _setTetapan_(jenis + 'Id', ''); _setTetapan_('lakaran' + jenis.charAt(0).toUpperCase() + jenis.slice(1), ''); if (lama) { try { DriveApp.getFileById(lama).setTrashed(true); } catch (e) {} } return { ok: true }; }
    var lak = String(d.lakaran || '');
    if (!/^data:image\/(png|jpeg);base64,/.test(lak) || lak.length > 45000) return { ok: false, message: 'Lakaran tidak sah.' };
    var bytes = Utilities.base64Decode(String(d.data || ''));
    if (!bytes.length || bytes.length > 3 * 1024 * 1024) return { ok: false, message: 'Fail mesti kurang daripada 3 MB.' };
    var f = _folderSub_('Tetapan').createFile(Utilities.newBlob(bytes, d.mime || 'image/png', jenis + (/png/.test(d.mime) ? '.png' : '.jpg')));
    _setTetapan_(jenis + 'Id', f.getId());
    _setTetapan_('lakaran' + jenis.charAt(0).toUpperCase() + jenis.slice(1), lak);
    if (lama) { try { DriveApp.getFileById(lama).setTrashed(true); } catch (e) {} }
    _log_(u.emel, '', 'Muat naik ' + jenis, '');
    return { ok: true };
  });
}
// Tandatangan dan cop pegawai sendiri (semua peranan). Digunakan dalam Borang PSK 9.1 sebagai "Disediakan oleh".
function uploadTtdSaya(token, jenis, d) {
  return _kunci_(function () {
    var u = _session_(token);
    if (['tandatangan', 'cop'].indexOf(jenis) < 0) return { ok: false, message: 'Jenis tidak sah.' };
    var kId = jenis + 'Id:' + u.emel, kLak = jenis + 'Lak:' + u.emel, tet = _tetapan_(), lama = tet[kId];
    if (!d) { _setTetapan_(kId, ''); _setTetapan_(kLak, ''); if (lama) { try { DriveApp.getFileById(lama).setTrashed(true); } catch (e) {} } return { ok: true }; }
    var lak = String(d.lakaran || '');
    if (!/^data:image\/(png|jpeg);base64,/.test(lak) || lak.length > 45000) return { ok: false, message: 'Lakaran tidak sah.' };
    var bytes = Utilities.base64Decode(String(d.data || ''));
    if (!bytes.length || bytes.length > 3 * 1024 * 1024) return { ok: false, message: 'Fail mesti kurang daripada 3 MB.' };
    var f = _folderSub_('Tetapan').createFile(Utilities.newBlob(bytes, d.mime || 'image/png', jenis + '-' + u.emel + (/png/.test(d.mime) ? '.png' : '.jpg')));
    _setTetapan_(kId, f.getId()); _setTetapan_(kLak, lak);
    if (lama) { try { DriveApp.getFileById(lama).setTrashed(true); } catch (e) {} }
    _log_(u.emel, '', 'Muat naik ' + jenis + ' sendiri', '');
    return { ok: true };
  });
}
function _setTetapan_(k, v) {
  var sh = _tab_(TAB.tetapan), n = sh.getLastRow();
  if (n >= 2) {
    var keys = sh.getRange(2, 1, n - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) if (String(keys[i][0]) === k) { sh.getRange(i + 2, 2).setValue(_txt_(v)); return; }
  }
  sh.appendRow([k, _txt_(v)]);
}

/* ======================= PENGGUNA (Admin) ======================= */

function _penggunaSemua_() {
  var senarai = _rows_(TAB.pengguna).map(function (r, i) {
    return { emel: _s_(r.Emel), nama: _s_(r.Nama), peranan: _s_(r.Peranan), aktif: _s_(r.Aktif) !== 'Tidak', jawatan: _s_(r.Jawatan), lokasi: _s_(r.Lokasi), adaKataLaluan: !!_s_(r.Salt), _i: i };
  });
  var ix = function (l) { var k = LOKASI_PEGAWAI.indexOf(l); return k < 0 ? (l ? LOKASI_PEGAWAI.length : LOKASI_PEGAWAI.length + 1) : k; };
  senarai.sort(function (a, b) { return ix(a.lokasi) - ix(b.lokasi) || (a.lokasi < b.lokasi ? -1 : a.lokasi > b.lokasi ? 1 : 0) || a._i - b._i; });
  senarai.forEach(function (x) { delete x._i; });
  return senarai;
}
function savePengguna(token, d) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    var emel = String(d.emel || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emel)) return { ok: false, message: 'Emel tidak sah.' };
    if (ROLES.indexOf(d.peranan) < 0) return { ok: false, message: 'Peranan tidak sah.' };
    var x = _findUser_(emel), sh = _tab_(TAB.pengguna);
    if (x) {
      if (x.emel === u.emel && d.peranan !== 'Admin') return { ok: false, message: 'Anda tidak boleh menurunkan peranan anda sendiri.' };
      sh.getRange(x.row, 2, 1, 2).setValues([_baris_([d.nama || x.nama, d.peranan])]);
      sh.getRange(x.row, 6).setValue(d.aktif === false ? 'Tidak' : 'Ya');
      sh.getRange(x.row, 8, 1, 2).setValues([[_txt_(d.jawatan || ''), _txt_(d.lokasi || '')]]);
      _clearUserCache_(emel);
      return { ok: true, message: 'Pengguna dikemas kini.' };
    }
    _addUserRow_(sh, emel, d.nama || emel, d.peranan, null, d.jawatan || '', d.lokasi || '');
    _log_(u.emel, '', 'Tambah pengguna', emel);
    return { ok: true, message: 'Pengguna ditambah. Pengguna MOH boleh terus log masuk dengan akaun Google.' };
  });
}
function padamPengguna(token, emel) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    emel = String(emel || '').trim().toLowerCase();
    if (emel === u.emel) return { ok: false, message: 'Anda tidak boleh memadam akaun anda sendiri.' };
    var x = _findUser_(emel); if (!x) return { ok: false, message: 'Pengguna tidak dijumpai.' };
    if (x.peranan === 'Admin' && _penggunaSemua_().filter(function (p) { return p.peranan === 'Admin' && p.aktif; }).length <= 1) return { ok: false, message: 'Sekurang-kurangnya seorang Admin aktif mesti ada.' };
    _tab_(TAB.pengguna).deleteRow(x.row);
    _clearUserCache_(emel);
    var props = PropertiesService.getScriptProperties(), all = props.getProperties(), cache = CacheService.getScriptCache();
    Object.keys(all).forEach(function (k) {
      if (k.indexOf('s_') === 0) { try { if (JSON.parse(all[k]).emel === emel) { props.deleteProperty(k); cache.remove(k); } } catch (e) {} }
    });
    _log_(u.emel, '', 'Padam pengguna', emel);
    return { ok: true, message: 'Pengguna ' + emel + ' dipadam. Akses ke SEMAK ditarik balik serta-merta.' };
  });
}
function janaKataLaluan(token, emel) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    var x = _findUser_(emel); if (!x) return { ok: false, message: 'Pengguna tidak dijumpai.' };
    var temp = _tempPassword_(), salt = Utilities.getUuid();
    _tab_(TAB.pengguna).getRange(x.row, 4, 1, 2).setValues([[_hash_(temp, salt), salt]]);
    _clearUserCache_(emel);
    _log_(u.emel, '', 'Jana kata laluan', emel);
    return { ok: true, temp: temp };
  });
}

/* ======================= SKEMA, FASA & PENUTUPAN ======================= */

// Tambah lajur baharu pada Sheet sedia ada (sekali sahaja).
function _skema_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('SKEMA') === '4') return;
  [[TAB.audit, AUDIT_COLS], [TAB.penemuan, PEN_COLS], [TAB.pengguna, USER_COLS]].forEach(function (x) {
    var sh = _tab_(x[0]), n = sh.getLastColumn();
    if (n < x[1].length) sh.getRange(1, n + 1, 1, x[1].length - n).setValues([x[1].slice(n)]).setFontWeight('bold').setBackground('#0B3B3C').setFontColor('#ffffff');
  });
  p.setProperty('SKEMA', '4');
}
function _hariIni_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function _tambahHari_(s, n) {
  var p = String(s || '').split('-').map(Number); if (!p[0]) return '';
  var d = new Date(p[0], p[1] - 1, p[2] + (+n || 0));
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}
function _bezaHari_(s) {
  var p = String(s || '').split('-').map(Number); if (!p[0]) return null;
  var t = _hariIni_().split('-').map(Number);
  return Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(t[0], t[1] - 1, t[2])) / 86400000);
}
var FASA_KUNCI = ['audit', 'analisa', 'maklum', 'tutup'];
function _tarikhSah_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? String(s) : ''; }
// Simpan medan fasa yang boleh diubah secara manual: tanda selesai, tarikh, tempoh dan tarikh tutup.
function _simpanFasa_(row, nilai, u) {
  var sh = _tab_(TAB.audit), lama = {};
  try { lama = JSON.parse(String(sh.getRange(row, 19).getValue() || '{}')); } catch (e) {}
  var n = nilai || {};
  FASA_KUNCI.forEach(function (k) {
    if (!n[k]) return;
    if (n[k].batal) { lama[k] = { ok: false, batal: true }; return; }
    var o = lama[k] || {};
    o.ok = true; o.manual = true; delete o.batal;
    if (n[k].tarikh !== undefined) o.tarikh = _tarikhSah_(n[k].tarikh) || _hariIni_();
    lama[k] = o;
  });
  if (n.tempoh !== undefined) lama.tempoh = Math.max(1, Math.min(365, +n.tempoh || 14));
  if (n.tarikhTutup !== undefined) lama.tarikhTutup = _tarikhSah_(n.tarikhTutup);
  sh.getRange(row, 19).setValue(JSON.stringify(lama));
  sh.getRange(row, 15).setValue(_now_());
  _log_(u.emel, String(sh.getRange(row, 1).getValue()), 'Kemaskini fasa', '');
  return { ok: true, fasa: lama };
}
// Tanda fasa secara automatik (contohnya selepas laporan dijana atau emel dihantar).
function _setFasa_(row, fn) {
  var sh = _tab_(TAB.audit), f = {};
  try { f = JSON.parse(String(sh.getRange(row, 19).getValue() || '{}')); } catch (e) {}
  fn(f);
  sh.getRange(row, 19).setValue(JSON.stringify(f));
  return f;
}

/* ======================= KENALAN & EMEL ======================= */

var RE_EMEL = /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[a-z]{2,}$/i;
function _kenalan_() {
  try { var k = JSON.parse(_tetapan_().kenalan || '[]'); return Array.isArray(k) ? k : []; } catch (e) { return []; }
}
function _simpanKenalan_(senarai, jenis, namaMap) {
  var k = _kenalan_(), ada = {};
  k.forEach(function (x) { ada[x.emel] = x; });
  senarai.forEach(function (e) { if (!ada[e]) { var o = { emel: e, nama: (namaMap && namaMap[e]) || '', jenis: jenis }; k.push(o); ada[e] = o; } });
  _setTetapan_('kenalan', JSON.stringify(k.slice(-200)));
}
function padamKenalan(token, emel) {
  return _kunci_(function () {
    var u = _session_(token); _bolehTulis_(u);
    var e = String(emel || '').toLowerCase();
    _setTetapan_('kenalan', JSON.stringify(_kenalan_().filter(function (x) { return x.emel !== e; })));
    return { ok: true };
  });
}
function _eksportPptx_(id) {
  var r = UrlFetchApp.fetch('https://docs.google.com/presentation/d/' + id + '/export/pptx', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Gagal menukar borang kepada PowerPoint (' + r.getResponseCode() + ').');
  return r.getBlob();
}
// Hantar surat, laporan dan borang kepada syarikat. Emel dihantar daripada akaun pemilik sistem.
function hantarEmel(token, auditId, d) {
  try {
    var u = _session_(token); _bolehTulis_(u);
    var row = _cariBaris_(TAB.audit, auditId); if (!row) return { ok: false, message: 'Audit tidak dijumpai.' };
    var a = _auditObj_(_rows_(TAB.audit).filter(function (r) { return r._row === row; })[0]), t = _jenis_(a.jenis);
    var bersih = function (L) { return (L || []).map(function (x) { return String(x || '').trim().toLowerCase(); }).filter(String).filter(function (x, i, A) { return A.indexOf(x) === i; }); };
    var ke = bersih(d.ke), cc = bersih(d.cc).filter(function (x) { return ke.indexOf(x) < 0; });
    if (!ke.length) return { ok: false, message: 'Pilih sekurang-kurangnya satu penerima.' };
    var salah = ke.concat(cc).filter(function (x) { return !RE_EMEL.test(x); });
    if (salah.length) return { ok: false, message: 'Alamat emel tidak sah: ' + salah.join(', ') };
    if (ke.length + cc.length > 30) return { ok: false, message: 'Terlalu ramai penerima (maksimum 30).' };
    var subjek = String(d.subjek || '').trim(), isi = String(d.isi || '').trim();
    if (!subjek || !isi) return { ok: false, message: 'Sila isi subjek dan kandungan emel.' };
    var L = d.lampiran || {}, lamp = [], nm = t.kod + ' ' + a.fasiliti;
    var pdf = function (id, nama) { return DriveApp.getFileById(id).getAs('application/pdf').setName(nama + '.pdf'); };
    if (L.surat) { if (!a.suratDocId) return { ok: false, message: 'Surat belum dijana.' }; lamp.push(pdf(a.suratDocId, 'Surat Laporan Pemeriksaan Teknikal ' + nm)); }
    if (L.laporan) { if (!a.laporanDocId) return { ok: false, message: 'Laporan belum dijana.' }; lamp.push(pdf(a.laporanDocId, 'Laporan Audit Teknikal ' + nm)); }
    if (L.borang) { if (!a.borangId) return { ok: false, message: 'Borang maklum balas belum dijana.' }; lamp.push(_eksportPptx_(a.borangId).setName('Borang Maklum Balas Penutupan Penemuan ' + nm + '.pptx')); }
    if (L.ncr) {
      if (!a.ncrDocId) return { ok: false, message: 'Borang PSK 9.1 belum dijana.' };
      lamp.push(pdf(a.ncrDocId, 'Borang PSK 9.1 NCR ' + a.fasiliti));
      var rw = UrlFetchApp.fetch('https://docs.google.com/document/d/' + a.ncrDocId + '/export?format=docx', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
      if (rw.getResponseCode() === 200) lamp.push(rw.getBlob().setName('Borang PSK 9.1 NCR ' + a.fasiliti + '.docx'));
    }
    if (L.slaid) { if (!a.slaidId) return { ok: false, message: 'Pembentangan belum dijana.' }; lamp.push(pdf(a.slaidId, 'Pembentangan Audit Teknikal ' + nm)); }
    var saiz = lamp.reduce(function (s, b) { return s + b.getBytes().length; }, 0);
    if (saiz > 24 * 1024 * 1024) return { ok: false, message: 'Jumlah lampiran ' + Math.round(saiz / 1048576) + ' MB melebihi had emel 24 MB. Buang satu lampiran (contohnya pembentangan) dan cuba lagi.' };
    var html = isi.split('\n').map(function (l) { return l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }).join('<br>');
    var o = { to: ke.join(','), subject: subjek, body: isi, htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">' + html + '</div>', name: u.nama || APP_NAME, replyTo: u.emel, attachments: lamp };
    if (cc.length) o.cc = cc.join(',');
    MailApp.sendEmail(o);
    var hari = _hariIni_();
    var f = _setFasa_(row, function (f) {
      f.maklum = { ok: true, auto: true, tarikh: hari, manual: false };
      f.emel = (f.emel || []).concat([{ masa: _now_(), oleh: u.emel, ke: ke, cc: cc, subjek: subjek, lampiran: Object.keys(L).filter(function (k) { return L[k]; }) }]).slice(-10);
      if (!f.tempoh) f.tempoh = +(a.surat && a.surat.tempoh) || 14;
      if (!f.tarikhTutup) f.tarikhTutup = _tambahHari_(hari, f.tempoh);
    });
    _simpanKenalan_(ke, 'syarikat', d.nama); _simpanKenalan_(cc, 'pegawai', d.nama);
    _log_(u.emel, auditId, 'Hantar emel', ke.concat(cc).join(', '));
    return { ok: true, fasa: f, baki: MailApp.getRemainingDailyQuota() };
  } catch (e) { return _err_(e); }
}

/* ======================= PERINGATAN HARIAN ======================= */

function setPeringatan(token, on) {
  return _kunci_(function () {
    var u = _session_(token); _hanyaAdmin_(u);
    ScriptApp.getProjectTriggers().forEach(function (tr) { if (tr.getHandlerFunction() === 'peringatanHarian') ScriptApp.deleteTrigger(tr); });
    if (on) ScriptApp.newTrigger('peringatanHarian').timeBased().everyDays(1).atHour(8).inTimezone('Asia/Kuala_Lumpur').create();
    _setTetapan_('peringatan', on ? 'Ya' : '');
    _log_(u.emel, '', on ? 'Hidupkan peringatan' : 'Matikan peringatan', '');
    return { ok: true };
  });
}
// Senarai audit yang sudah dimaklumkan tetapi belum ditutup, dengan baki hari ke tarikh tutup.
function _pantauTutup_() {
  var ring = _ringkasSemua_(), out = [];
  _rows_(TAB.audit).forEach(function (r) {
    var a = _auditObj_(r); if (a.status === 'Dipadam' || a.status === 'Selesai') return;
    var g = ring[a.id] || { jum: 0, selesai: 0, ncrBuka: 0 }, f = a.fasa || {};
    if (!(f.maklum && f.maklum.ok) || (f.tutup && f.tutup.ok) || !g.jum || g.selesai >= g.jum) return;
    var tt = f.tarikhTutup || _tambahHari_(f.maklum.tarikh, f.tempoh || 14);
    out.push({ a: a, buka: g.jum - g.selesai, ncrBuka: g.ncrBuka, tarikhTutup: tt, hari: _bezaHari_(tt) });
  });
  return out;
}
function peringatanHarian(e) {
  if (!e || !e.triggerUid || !ScriptApp.getProjectTriggers().some(function (t) { return t.getUniqueId() === e.triggerUid; })) return;
  var L = _pantauTutup_().filter(function (x) { return x.hari !== null && x.hari <= 3; });
  if (!L.length) return;
  var admin = _rows_(TAB.pengguna).filter(function (r) { return _s_(r.Peranan) === 'Admin' && _s_(r.Aktif) !== 'Tidak'; }).map(function (r) { return _s_(r.Emel).toLowerCase(); });
  var per = {};
  L.forEach(function (x) { admin.concat([x.a.olehEmel]).forEach(function (m) { if (!RE_EMEL.test(m)) return; (per[m] = per[m] || []).indexOf(x) < 0 && per[m].push(x); }); });
  Object.keys(per).forEach(function (m) {
    var baris = per[m].sort(function (p, q) { return p.hari - q.hari; }).map(function (x) {
      var st = x.hari < 0 ? 'LEWAT ' + (-x.hari) + ' hari' : x.hari === 0 ? 'TAMAT HARI INI' : x.hari + ' hari lagi';
      return '- ' + x.a.fasiliti + ' (' + x.a.jenis + '): ' + x.buka + ' penemuan belum ditutup (' + x.ncrBuka + ' NCR). Tarikh tutup ' + _fd_(x.tarikhTutup) + ', ' + st + '.';
    });
    MailApp.sendEmail({ to: m, name: APP_NAME, subject: '[SEMAK] Peringatan penutupan NCR: ' + per[m].length + ' audit perlu perhatian',
      body: 'Assalamualaikum dan salam sejahtera,\n\nAudit berikut menghampiri atau telah melepasi tarikh tutup penemuan:\n\n' + baris.join('\n') + '\n\nSila semak status penutupan dalam SEMAK: ' + LAUNCHER_URL + '\n\nEmel ini dijana secara automatik oleh SEMAK.' });
  });
}
