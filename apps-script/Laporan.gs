/**
 * SEMAK - Penyusunan penemuan, analisa, dan penjanaan Laporan Audit serta Surat Laporan
 * sebagai Google Docs (boleh dimuat turun sebagai Word atau PDF).
 */

var BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];

/* ======================= TARIKH & NOMBOR ======================= */

function _pd_(s) { var p = String(s || '').split('-').map(Number); return p[0] ? new Date(p[0], (p[1] || 1) - 1, p[2] || 1) : null; }
function _fd_(s) { var d = _pd_(s); return d ? d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() : ''; }
function _julat_(a, b) {
  var x = _pd_(a), y = _pd_(b);
  if (!x) return '';
  if (!y || +x === +y) return _fd_(a);
  if (x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear()) {
    var gap = Math.round((y - x) / 864e5);
    return x.getDate() + (gap === 1 ? ' dan ' : ' hingga ') + y.getDate() + ' ' + BULAN[y.getMonth()] + ' ' + y.getFullYear();
  }
  return _fd_(a) + ' hingga ' + _fd_(b);
}
var _U_ = ['kosong', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan'];
function _kata_(n) {
  n = Math.floor(n);
  if (n < 10) return _U_[n];
  if (n === 10) return 'sepuluh';
  if (n === 11) return 'sebelas';
  if (n < 20) return _U_[n - 10] + ' belas';
  if (n < 100) { var p = Math.floor(n / 10), r = n % 10; return _U_[p] + ' puluh' + (r ? ' ' + _U_[r] : ''); }
  if (n < 1000) { var p2 = Math.floor(n / 100), r2 = n % 100; return (p2 === 1 ? 'seratus' : _U_[p2] + ' ratus') + (r2 ? ' ' + _kata_(r2) : ''); }
  var p3 = Math.floor(n / 1000), r3 = n % 1000; return (p3 === 1 ? 'seribu' : _kata_(p3) + ' ribu') + (r3 ? ' ' + _kata_(r3) : '');
}
function _kn_(n) { return _kata_(n) + ' (' + n + ')'; }
function _sub_(t, a) { return String(t || '').split('{fasiliti}').join(a.fasiliti || '').split('{daerah}').join(a.daerah || ''); }
function _servisOf_(t) {
  return String(t.servis || '').split('\n').map(function (l) { return l.trim(); }).filter(String).map(function (l) {
    var p = l.split('|'), kod = p[0].trim(); return { kod: kod, nama: (p.slice(1).join('|').trim() || kod) };
  });
}
function _hijri_() {
  try {
    var t = new Intl.DateTimeFormat('ms-MY-u-ca-islamic-umalqura', { month: 'long', year: 'numeric' }).format(new Date());
    return t.replace(/\s*(H|AH|SH)\.?$/i, '') + 'H';
  } catch (e) { return ''; }
}

/* ======================= MODEL ======================= */

function _kira_(items) {
  var c = { ncr: 0, teg: 0, pem: 0, good: 0 };
  items.forEach(function (f) { if (_isNcr_(f.kategori)) c.ncr++; else if (_isGood_(f.kategori)) c.good++; else if (/pemerhatian/i.test(f.kategori)) c.pem++; else c.teg++; });
  c.jum = c.ncr + c.teg + c.pem; return c;
}
// Susun ikut perkhidmatan (turutan skop), kemudian lokasi (ikut kemunculan pertama), kemudian masa direkod. Nombor berturutan.
function _model_(a, F, t) {
  var sv = _servisOf_(t), ord = a.skop && a.skop.length ? a.skop.slice() : sv.map(function (s) { return s.kod; });
  F.forEach(function (f) { if (ord.indexOf(f.perkhidmatan) < 0) ord.push(f.perkhidmatan); });
  var nm = function (k) { for (var i = 0; i < sv.length; i++) if (sv[i].kod === k) return sv[i].nama; return k || 'Lain-lain'; };
  var G = [], n = 0;
  ord.forEach(function (k) {
    var items = F.filter(function (f) { return f.perkhidmatan === k; }).sort(function (x, y) { return x.createdAt - y.createdAt; });
    if (!items.length) return;
    var locs = [];
    items.forEach(function (f) { var l = String(f.lokasi || 'Lain-lain').trim(); if (locs.indexOf(l) < 0) locs.push(l); });
    var arr = [];
    locs.forEach(function (l) { items.forEach(function (f) { if (String(f.lokasi || 'Lain-lain').trim() === l) { f.no = ++n; f.lokasiN = l; arr.push(f); } }); });
    G.push({ kod: k, nama: nm(k), items: arr });
  });
  var all = [];
  G.forEach(function (g) { all = all.concat(g.items); });
  var c = _kira_(all);
  var per = G.map(function (g) { var x = _kira_(g.items); x.kod = g.kod; x.nama = g.nama; return x; });
  var tema = {}, lok = {};
  all.forEach(function (f) {
    if (_isGood_(f.kategori)) return;
    var k = f.tema || 'Lain-lain', o = tema[k] || (tema[k] = { nama: k, ncr: 0, teg: 0, no: [] });
    if (_isNcr_(f.kategori)) o.ncr++; else o.teg++; o.no.push(f.no);
    var l = lok[f.lokasiN] || (lok[f.lokasiN] = { nama: f.lokasiN, ncr: 0, teg: 0 });
    if (_isNcr_(f.kategori)) l.ncr++; else l.teg++;
  });
  var temaL = Object.keys(tema).map(function (k) { var o = tema[k]; o.jum = o.ncr + o.teg; return o; }).sort(function (x, y) { return y.jum - x.jum; });
  var lokL = Object.keys(lok).map(function (k) { var o = lok[k]; o.jum = o.ncr + o.teg; return o; }).sort(function (x, y) { return y.jum - x.jum; });
  var pri = all.filter(function (f) { return f.keutamaan && !_isGood_(f.kategori); });
  var good = all.filter(function (f) { return _isGood_(f.kategori); });
  var tarikh = _julat_(a.tarikhMula, a.tarikhAkhir);
  var pct = function (x) { return c.jum ? Math.round(x / c.jum * 100) : 0; };
  var ps = per.slice().sort(function (x, y) { return y.jum - x.jum; });

  var r1 = 'Audit teknikal ' + t.kod + ' di ' + a.fasiliti + ' pada ' + tarikh + ' merekodkan ' + c.jum + ' penemuan, iaitu ' + c.ncr + ' ketidakpatuhan (NCR) dan ' + (c.teg + c.pem) + ' teguran' + (c.pem ? ' dan pemerhatian' : '') + '. NCR merangkumi ' + pct(c.ncr) + '% daripada keseluruhan penemuan.';
  if (ps[0] && ps[0].jum) {
    r1 += ' Perkhidmatan ' + ps[0].kod + ' mencatatkan bilangan tertinggi dengan ' + ps[0].jum + ' penemuan (' + pct(ps[0].jum) + '%)';
    var lain = ps.slice(1).filter(function (p) { return p.jum; }).map(function (p) { return p.kod + ' (' + p.jum + ')'; });
    r1 += lain.length ? ', diikuti ' + lain.join(', ') + '.' : '.';
  }
  if (good.length) r1 += ' Sebanyak ' + good.length + ' amalan baik (good practice) turut direkodkan.';
  var rumusan = [r1];
  if (temaL[0]) rumusan.push('Tema penemuan paling kerap ialah ' + temaL[0].nama.toLowerCase() + ' (' + temaL[0].jum + ' penemuan)' + (temaL[1] ? ', diikuti ' + temaL[1].nama.toLowerCase() + ' (' + temaL[1].jum + ')' : '') + '.' + (pri.length ? ' Sebanyak ' + pri.length + ' penemuan dikenal pasti sebagai keutamaan tinggi kerana melibatkan risiko keselamatan dan memerlukan tindakan segera.' : ''));
  var lokTeks = lokL.length ? lokL[0].nama + ' mencatatkan penemuan tertinggi iaitu ' + lokL[0].jum + ' penemuan (' + lokL[0].ncr + ' NCR).' + (lokL.length > 1 ? ' Diikuti oleh ' + lokL.slice(1, 4).map(function (l) { return l.nama + ' (' + l.jum + ')'; }).join(', ') + '.' : '') : '';
  var syor = String(a.syor || '').split('\n').map(function (s) { return s.trim(); }).filter(String);
  if (!syor.length) {
    if (pri.length) syor.push('Pihak syarikat hendaklah mengambil tindakan segera terhadap ' + pri.length + ' penemuan keutamaan tinggi dan melaporkan status pembetulan kepada Jabatan.');
    syor.push('Mengemukakan pelan tindakan pembetulan (Corrective Action Plan) bagi kesemua ' + c.jum + ' penemuan, lengkap dengan tarikh sasaran, dalam tempoh ' + ((a.surat && +a.surat.tempoh) || 14) + ' hari.');
    syor.push('Menyemak semula status PPM dan kalibrasi bagi semua aset di fasiliti, bukan hanya aset yang diaudit.');
    syor.push('Melaksanakan pemeriksaan bersama secara berkala dan memperkukuh pemantauan melalui senarai semak harian serta audit dalaman oleh penyelia.');
  }
  return { G: G, all: all, c: c, per: per, temaL: temaL, lokL: lokL, pri: pri, good: good, tarikh: tarikh, rumusan: rumusan, lokTeks: lokTeks, syor: syor, t: t };
}
function _modelRingkas_(M) {
  return { c: M.c, per: M.per, temaL: M.temaL, lokL: M.lokL, pri: M.pri.map(function (f) { return f.no; }), tarikh: M.tarikh, rumusan: M.rumusan, lokTeks: M.lokTeks, syor: M.syor,
    kumpulan: M.G.map(function (g) { return { kod: g.kod, nama: g.nama, n: g.items.length }; }) };
}
function _baris3_(f, t) {
  var L = [[f.no + '. ' + f.kategori + ': ', f.penemuan]];
  if (_isGood_(f.kategori)) { if (f.implikasi) L.push(['Catatan: ', f.implikasi]); return L; }
  L.push(['Implikasi: ', f.implikasi || '']);
  L.push(['Cadangan Pembaikan: ', f.cadangan || '']);
  if (t.deduction) L.push(['Cadangan Deduction: ', f.deduction || '']);
  return L;
}

/* ======================= SURAT ======================= */

function _suratData_(a, t, M) {
  var s = a.surat || {}, tet = _tetapan_();
  var ada = M.G.map(function (g) { return g.kod; });
  var sv = _servisOf_(t).filter(function (x) { return a.skop.length ? a.skop.indexOf(x.kod) >= 0 : (!ada.length || ada.indexOf(x.kod) >= 0); }).filter(function (x) { return !/umum|dokumen/i.test(x.nama); }).map(function (x) { return x.nama; });
  var skop = sv.length > 1 ? sv.slice(0, -1).join(', ') + ' dan ' + sv[sv.length - 1] : (sv[0] || '');
  var d = new Date();
  var v = function (k, def) { return s[k] != null && s[k] !== '' ? s[k] : def; };
  var D = {
    rujukan: v('rujukan', 'JKNPP.6/600-3/1/4 JILID (  ) BIL (  )'), tarikh: v('tarikh', BULAN[d.getMonth()] + ' ' + d.getFullYear()), hijri: v('hijri', _hijri_()),
    syarikat: v('syarikat', t.syarikat || ''), alamat: v('alamat', t.alamat || ''), up: v('up', _sub_(t.up, a)),
    tajuk: v('tajuk', 'LAPORAN LAWATAN PEMERIKSAAN TEKNIKAL ' + t.nama.toUpperCase() + ' ' + a.fasiliti.toUpperCase() + (a.daerah ? ', DAERAH ' + a.daerah.toUpperCase() : '') + ', PULAU PINANG'),
    wakil: v('wakil', _sub_(t.wakil, a)), skop: v('skop', skop), kontrak: v('kontrak', t.kontrak || 'kontrak'), tempoh: +(s.tempoh || 14),
    nama: v('nama', tet.nama || ''), jawatan: v('jawatan', tet.jawatan || JAWATAN_LALAI), sk: v('sk', _sub_(t.sk, a)), tandatangan: s.tandatangan !== false
  };
  D.perenggan = _perenggan_(a, t, D, M);
  return D;
}
function _perenggan_(a, t, D, M) {
  var c = M.c;
  var p2 = 'Sepertimana pihak tuan sedia maklum, lawatan pemeriksaan teknikal ' + t.nama + ' telah diadakan pada ' + M.tarikh + ' di ' + a.fasiliti + ' yang disertai oleh ' + D.wakil + '. Skop pemeriksaan adalah meliputi ' + D.skop + ' secara menyeluruh serta pematuhan terhadap ' + D.kontrak + '.';
  var parts = [_kn_(c.ncr) + ' ketidakpatuhan (NCR)'];
  if (c.teg) parts.push(_kn_(c.teg) + ' teguran');
  if (c.pem) parts.push(_kn_(c.pem) + ' pemerhatian');
  var pecah = parts.length > 1 ? ' yang terdiri daripada ' + parts.slice(0, -1).join(', ') + ' dan ' + parts[parts.length - 1] : '';
  var p3 = 'Hasil lawatan pemeriksaan teknikal tersebut mendapati bahawa terdapat ' + _kn_(c.jum) + ' penemuan' + pecah + ' terhadap Technical Requirement and Performances Indicators (TRPI) dan Project Operation Guidelines (POG) yang telah termaktub di dalam ' + D.kontrak + '. Sehubungan dengan itu, pihak tuan adalah dimohon untuk memastikan tindakan penambahbaikan dilaksanakan dengan kadar segera dan mengemukakan maklum balas terhadap penemuan tersebut dalam tempoh ' + _kn_(D.tempoh) + ' hari daripada tarikh surat ini dikeluarkan.';
  return ['Dengan segala hormatnya saya merujuk perkara di atas.', p2, p3, 'Perhatian dan tindakan pihak tuan berhubung perkara ini amatlah dihargai.'];
}

/* ======================= GOOGLE DOCS ======================= */

var WARNA_KEPALA = '#D9E8F5';

function _docBaru_(a, row, col, nama) {
  var sh = _tab_(TAB.audit), id = String(sh.getRange(row, col).getValue() || ''), doc = null;
  if (id) { try { doc = DocumentApp.openById(id); } catch (e) { doc = null; } }
  if (doc) { var b = doc.getBody(); b.clear(); doc.setName(nama); return doc; }
  doc = DocumentApp.create(nama);
  try { DriveApp.getFileById(doc.getId()).moveTo(_folderAudit_(a.id, row)); } catch (e) {}
  sh.getRange(row, col).setValue(doc.getId());
  return doc;
}
function _gaya_(body) {
  var st = {}; st[DocumentApp.Attribute.FONT_FAMILY] = 'Arial'; st[DocumentApp.Attribute.FONT_SIZE] = 11;
  body.setAttributes(st);
  body.setMarginTop(56).setMarginBottom(56).setMarginLeft(56).setMarginRight(56);
}
function _p_(body, text, o) {
  o = o || {};
  var p = body.appendParagraph(String(text == null ? '' : text));
  p.setFontFamily('Arial').setFontSize(o.sz || 11).setBold(!!o.b).setSpacingAfter(o.after == null ? 6 : o.after).setSpacingBefore(o.before || 0);
  if (o.al) p.setAlignment(o.al);
  if (o.ind) p.setIndentStart(o.ind).setIndentFirstLine(o.ind1 == null ? o.ind : o.ind1);
  return p;
}
// Jadual: rows = array baris, setiap sel = string atau array [[label tebal, teks], ...]. hdr = bil baris kepala.
function _jadual_(body, rows, o) {
  o = o || {};
  var plain = rows.map(function (r) { return r.map(function (c) { return typeof c === 'string' ? c : ''; }); });
  var tb = body.appendTable(plain);
  tb.setBorderWidth(0.75).setBorderColor('#444444');
  for (var i = 0; i < rows.length; i++) {
    var tr = tb.getRow(i);
    for (var j = 0; j < rows[i].length; j++) {
      var cell = tr.getCell(j), v = rows[i][j];
      cell.setPaddingTop(3).setPaddingBottom(3).setPaddingLeft(5).setPaddingRight(5).setVerticalAlignment(DocumentApp.VerticalAlignment.TOP);
      if (o.w && o.w[j]) cell.setWidth(o.w[j]);
      if (i < (o.hdr || 0)) { cell.setBackgroundColor(WARNA_KEPALA); cell.editAsText().setBold(true); cell.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER); }
      else if (o.tengah && o.tengah.indexOf(j) >= 0) cell.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      if (o.tebal && o.tebal(i, j)) cell.editAsText().setBold(true);
      if (Array.isArray(v)) {
        cell.clear();
        v.forEach(function (pair, k) {
          var p = k === 0 ? cell.getChild(0).asParagraph() : cell.appendParagraph('');
          p.setText(pair[0] + pair[1]); p.setSpacingAfter(4).setFontFamily('Arial').setFontSize(10.5);
          var tx = p.editAsText(); tx.setBold(false); if (pair[0]) tx.setBold(0, pair[0].length - 1, true);
        });
      }
      cell.editAsText().setFontFamily('Arial').setFontSize(10.5);
    }
  }
  body.appendParagraph('').setSpacingAfter(4);
  return tb;
}
function _imejSel_(cell, fileIds, lebar) {
  var first = true;
  fileIds.forEach(function (fid) {
    try {
      var blob = DriveApp.getFileById(fid).getBlob();
      var p = first ? cell.getChild(0).asParagraph() : cell.appendParagraph('');
      first = false;
      p.setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingAfter(4);
      var im = p.appendInlineImage(blob), w = im.getWidth(), h = im.getHeight(), k = Math.min(lebar / w, 150 / h, 1);
      im.setWidth(Math.round(w * k)).setHeight(Math.round(h * k));
    } catch (e) {}
  });
}

function janaLaporan(token, auditId) {
  try {
    var u = _session_(token);
    var row = _cariBaris_(TAB.audit, auditId); if (!row) return { ok: false, message: 'Audit tidak dijumpai.' };
    var a = _auditObj_(_rows_(TAB.audit).filter(function (r) { return r._row === row; })[0]);
    var t = _jenis_(a.jenis), F = _penemuanAudit_(auditId);
    if (!F.length) return { ok: false, message: 'Belum ada penemuan untuk dilaporkan.' };
    var G = _gambarAudit_(auditId), M = _model_(a, F, t);
    var AL = DocumentApp.HorizontalAlignment;
    var doc = _docBaru_(a, row, 17, 'Laporan Audit Teknikal ' + t.kod + ' ' + a.fasiliti);
    var b = doc.getBody(); _gaya_(b);
    var c = M.c, hasP = c.pem > 0, hasG = c.good > 0;

    // Muka depan
    _p_(b, '', { after: 120 });
    ['AUDIT TEKNIKAL', t.nama.toUpperCase(), a.fasiliti.toUpperCase(), '', M.tarikh.toUpperCase(), ''].forEach(function (l) { _p_(b, l, { b: true, sz: 16, al: AL.CENTER, after: 8 }); });
    M.G.forEach(function (g) { _p_(b, g.nama.toUpperCase(), { b: true, sz: 12, al: AL.CENTER, after: 4 }); });
    b.appendPageBreak();

    // Ringkasan
    _p_(b, 'RINGKASAN PENEMUAN', { b: true, sz: 12, after: 8 });
    var hdr = ['PERKHIDMATAN', 'NCR', 'TEGURAN'].concat(hasP ? ['PEMERHATIAN'] : []).concat(hasG ? ['GOOD PRACTICE'] : []).concat(['JUMLAH']);
    var baris = function (n, x) { return [n, String(x.ncr), String(x.teg)].concat(hasP ? [String(x.pem)] : []).concat(hasG ? [String(x.good)] : []).concat([String(x.jum)]); };
    var rr = [hdr].concat(M.per.map(function (p) { return baris(p.nama, p); })).concat([baris('JUMLAH', c)]);
    var ten = []; for (var k = 1; k < hdr.length; k++) ten.push(k);
    _jadual_(b, rr, { hdr: 1, tengah: ten, tebal: function (i, j) { return i === rr.length - 1 || j === hdr.length - 1; } });

    // Analisa
    _p_(b, 'ANALISA DAN RUMUSAN PENEMUAN', { b: true, sz: 12, before: 8, after: 8 });
    _p_(b, '1. Rumusan Eksekutif', { b: true });
    M.rumusan.forEach(function (p) { _p_(b, p, { al: AL.JUSTIFY }); });
    _p_(b, '2. Analisa Mengikut Tema', { b: true, before: 6 });
    _jadual_(b, [['TEMA', 'NCR', 'TEGURAN', 'JUMLAH', 'NO. PENEMUAN']].concat(M.temaL.map(function (x) { return [x.nama, String(x.ncr), String(x.teg), String(x.jum), x.no.join(', ')]; })), { hdr: 1, tengah: [1, 2, 3] });
    _p_(b, '3. Analisa Mengikut Lokasi', { b: true, before: 6 });
    _p_(b, M.lokTeks, { al: AL.JUSTIFY });
    if (M.lokL.length) _jadual_(b, [['LOKASI', 'NCR', 'TEGURAN', 'JUMLAH']].concat(M.lokL.map(function (x) { return [x.nama, String(x.ncr), String(x.teg), String(x.jum)]; })), { hdr: 1, tengah: [1, 2, 3] });
    _p_(b, '4. Penemuan Keutamaan Tinggi', { b: true, before: 6 });
    if (M.pri.length) {
      _p_(b, 'Penemuan berikut melibatkan risiko keselamatan kepada pesakit, kakitangan atau operasi dan perlu diambil tindakan segera:', { al: AL.JUSTIFY });
      _jadual_(b, [['NO.', 'PENEMUAN', 'LOKASI', 'PERKHIDMATAN']].concat(M.pri.map(function (f) { return [String(f.no), f.penemuan, f.lokasiN, f.perkhidmatan]; })), { hdr: 1, tengah: [0, 3] });
    } else _p_(b, 'Tiada penemuan ditandakan sebagai keutamaan tinggi.');
    _p_(b, '5. Kesimpulan dan Syor', { b: true, before: 6 });
    M.syor.forEach(function (s, i) { _p_(b, (i + 1) + '.  ' + s, { al: AL.JUSTIFY, ind: 18, ind1: 0 }); });
    if (M.good.length) {
      _p_(b, '6. Amalan Baik (Good Practice)', { b: true, before: 6 });
      M.good.forEach(function (f) { _p_(b, '•  ' + f.penemuan + ' (' + f.lokasiN + ')', { ind: 18, ind1: 0 }); });
    }
    b.appendPageBreak();

    // Terperinci
    _p_(b, 'MAKLUMAT PENEMUAN TERPERINCI', { b: true, sz: 12, after: 8 });
    var W = [95, 245, 175];
    M.G.forEach(function (g) {
      var rows = [['PERKHIDMATAN: ' + g.nama.toUpperCase(), '', ''], ['KAWASAN / SKOP / ISU', 'PEMERHATIAN & KOMEN', 'GAMBAR (JIKA ADA)']];
      g.items.forEach(function (f) { rows.push([f.lokasiN, _baris3_(f, t), '']); });
      var tb = _jadual_(b, rows, { hdr: 2, w: W });
      try { tb.getRow(0).getCell(0).merge ? null : null; } catch (e) {}
      // gabung sel kepala perkhidmatan
      try { var r0 = tb.getRow(0); r0.getCell(2).merge(); r0.getCell(1).merge(); r0.getCell(0).getChild(0).asParagraph().setAlignment(AL.LEFT); } catch (e) {}
      g.items.forEach(function (f, i) {
        var ids = G.filter(function (x) { return x.penemuanId === f.id; }).map(function (x) { return x.fileId; });
        if (ids.length) _imejSel_(tb.getRow(i + 2).getCell(2), ids, 160);
      });
    });

    // Pasukan
    var pas = String(a.pasukan || '').split('\n').map(function (l) { return l.trim(); }).filter(String).map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); });
    if (pas.length) {
      _p_(b, 'LAMPIRAN: PASUKAN AUDIT', { b: true, sz: 12, before: 10, after: 8 });
      _jadual_(b, [['BIL', 'NAMA', 'JAWATAN / PTJ', 'PERANAN']].concat(pas.map(function (r, i) { return [String(i + 1), r[0] || '', r[1] || '', r[2] || '']; })), { hdr: 1, tengah: [0] });
    }
    doc.saveAndClose();
    _log_(u.emel, auditId, 'Jana laporan', '');
    return _pautanDoc_(doc.getId());
  } catch (e) { return _err_(e); }
}

function janaSurat(token, auditId) {
  try {
    var u = _session_(token);
    var row = _cariBaris_(TAB.audit, auditId); if (!row) return { ok: false, message: 'Audit tidak dijumpai.' };
    var a = _auditObj_(_rows_(TAB.audit).filter(function (r) { return r._row === row; })[0]);
    var t = _jenis_(a.jenis), F = _penemuanAudit_(auditId), M = _model_(a, F, t), D = _suratData_(a, t, M), tet = _tetapan_();
    var AL = DocumentApp.HorizontalAlignment;
    var doc = _docBaru_(a, row, 18, 'Surat Laporan Pemeriksaan Teknikal ' + t.kod + ' ' + a.fasiliti);
    var b = doc.getBody(); _gaya_(b); b.setMarginLeft(72).setMarginRight(72);

    if (tet.logoId) { try { var lp = b.getChild(0).asParagraph(); lp.setAlignment(AL.CENTER); var li = lp.appendInlineImage(DriveApp.getFileById(tet.logoId).getBlob()); var k0 = Math.min(90 / li.getHeight(), 1); li.setWidth(Math.round(li.getWidth() * k0)).setHeight(Math.round(li.getHeight() * k0)); } catch (e) {} }
    var kep = String(tet.kepala || KEPALA_LALAI).split('\n');
    kep.forEach(function (l, i) { _p_(b, l, { b: i < 2, sz: i < 2 ? 11 : 9, al: AL.CENTER, after: 0 }); });
    var hr = b.appendHorizontalRule();
    _p_(b, '', { after: 4 });
    _p_(b, 'Ruj. Kami : ' + D.rujukan, { al: AL.RIGHT, after: 0 });
    _p_(b, 'Tarikh : ' + D.tarikh, { al: AL.RIGHT, after: 0 });
    _p_(b, D.hijri, { al: AL.RIGHT, after: 12 });
    _p_(b, 'Pengarah', { after: 0 });
    _p_(b, D.syarikat, { after: 0 });
    String(D.alamat || '').split('\n').forEach(function (l) { if (l.trim()) _p_(b, l, { after: 0 }); });
    _p_(b, '', { after: 0 });
    _p_(b, 'u.p.: ' + D.up, { after: 10 });
    _p_(b, 'Tuan,', { after: 10 });
    _p_(b, D.tajuk, { b: true, al: AL.JUSTIFY, after: 10 });
    D.perenggan.forEach(function (p, i) { _p_(b, (i && i < 3 ? (i + 1) + '.  ' : '') + p, { al: AL.JUSTIFY, after: 10 }); });
    _p_(b, 'Sekian, terima kasih.', { after: 10 });
    _p_(b, '“MALAYSIA MADANI”', { b: true, after: 0 });
    _p_(b, '“BERKHIDMAT UNTUK NEGARA”', { b: true, after: 10 });
    _p_(b, 'Saya yang menjalankan amanah,', { after: 4 });
    var sp = _p_(b, '', { after: 2 });
    if (D.tandatangan) {
      ['tandatanganId', 'copId'].forEach(function (k) {
        if (!tet[k]) return;
        try { var im = sp.appendInlineImage(DriveApp.getFileById(tet[k]).getBlob()); var kk = Math.min(150 / im.getWidth(), 75 / im.getHeight(), 1); im.setWidth(Math.round(im.getWidth() * kk)).setHeight(Math.round(im.getHeight() * kk)); sp.appendText('    '); } catch (e) {}
      });
    }
    if (!D.tandatangan || (!tet.tandatanganId && !tet.copId)) { _p_(b, ''); _p_(b, ''); }
    _p_(b, '(' + (D.nama ? D.nama.toUpperCase() : 'NAMA PENANDATANGAN') + ')', { b: true, after: 0 });
    String(D.jawatan || '').split('\n').forEach(function (l) { _p_(b, l, { after: 0 }); });
    _p_(b, '', { after: 10 });
    _p_(b, 's.k.:', { after: 2 });
    String(D.sk || '').split('\n').forEach(function (l) { _p_(b, l, { sz: 10, after: 0, ind: 18 }); });
    doc.saveAndClose();
    _log_(u.emel, auditId, 'Jana surat', '');
    return _pautanDoc_(doc.getId());
  } catch (e) { return _err_(e); }
}
function _pautanDoc_(id) {
  return { ok: true, id: id, url: 'https://docs.google.com/document/d/' + id + '/edit',
    docx: 'https://docs.google.com/document/d/' + id + '/export?format=docx', pdf: 'https://docs.google.com/document/d/' + id + '/export?format=pdf' };
}

/* Eksport CSV senarai penemuan (untuk Excel). */
function eksportCsv(token, auditId) {
  try {
    _session_(token);
    var row = _cariBaris_(TAB.audit, auditId); if (!row) return { ok: false, message: 'Audit tidak dijumpai.' };
    var a = _auditObj_(_rows_(TAB.audit).filter(function (r) { return r._row === row; })[0]), t = _jenis_(a.jenis);
    var M = _model_(a, _penemuanAudit_(auditId), t);
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var out = [['No', 'Perkhidmatan', 'Lokasi', 'Kategori', 'Penemuan', 'Implikasi', 'Cadangan Pembaikan', 'Cadangan Deduction', 'Tema', 'Keutamaan', 'Status', 'Pemeriksa']];
    M.all.forEach(function (f) { out.push([f.no, f.perkhidmatan, f.lokasiN, f.kategori, f.penemuan, f.implikasi, f.cadangan, f.deduction, f.tema, f.keutamaan ? 'Ya' : '', f.status, f.auditor]); });
    return { ok: true, nama: 'Penemuan ' + t.kod + ' ' + a.fasiliti + '.csv', data: '\ufeff' + out.map(function (r) { return r.map(q).join(','); }).join('\r\n') };
  } catch (e) { return _err_(e); }
}
