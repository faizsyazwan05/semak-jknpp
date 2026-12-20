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

var _SZ_ = 10;
var WARNA_KEPALA = '#0000FF', WARNA_JUMLAH = '#FFC000', WARNA_SUB = '#1155CC';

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
  var st = {}; st[DocumentApp.Attribute.FONT_FAMILY] = 'Arial'; st[DocumentApp.Attribute.FONT_SIZE] = 10;
  body.setAttributes(st);
  body.setMarginTop(50).setMarginBottom(50).setMarginLeft(54).setMarginRight(54);
}
function _p_(body, text, o) {
  o = o || {};
  var p = body.appendParagraph(String(text == null ? '' : text));
  p.setFontFamily('Arial').setFontSize(o.sz || _SZ_).setBold(!!o.b).setSpacingAfter(o.after == null ? 6 : o.after).setSpacingBefore(o.before || 0).setLineSpacing(1.1);
  if (o.c) p.setForegroundColor(o.c); else p.setForegroundColor('#000000');
  if (o.al) p.setAlignment(o.al);
  if (o.ind) p.setIndentStart(o.ind).setIndentFirstLine(o.ind1 == null ? o.ind : o.ind1);
  return p;
}
// Senarai berbintik: label tebal di hadapan (pilihan), kemudian teks.
function _bintik_(body, label, teks) {
  var li = body.appendListItem((label || '') + (teks || ''));
  li.setGlyphType(DocumentApp.GlyphType.BULLET).setFontFamily('Arial').setFontSize(10).setSpacingAfter(4).setLineSpacing(1.1).setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
  var tx = li.editAsText(); tx.setBold(false).setForegroundColor('#000000');
  if (label) tx.setBold(0, label.length - 1, true);
  return li;
}
// Jadual: rows = array baris, setiap sel = string atau array [[label tebal, teks], ...]. hdr = bil baris kepala (biru, teks putih).
// o.jum = indeks baris jumlah (kuning), o.emas = indeks baris tajuk perkhidmatan (kuning).
function _jadual_(body, rows, o) {
  o = o || {};
  var plain = rows.map(function (r) { return r.map(function (c) { return typeof c === 'string' ? c : ''; }); });
  var tb = body.appendTable(plain);
  tb.setBorderWidth(0.75).setBorderColor('#000000');
  for (var i = 0; i < rows.length; i++) {
    var tr = tb.getRow(i), kepala = i < (o.hdr || 0) && i !== o.emas;
    for (var j = 0; j < rows[i].length; j++) {
      var cell = tr.getCell(j), v = rows[i][j];
      cell.setPaddingTop(3).setPaddingBottom(3).setPaddingLeft(5).setPaddingRight(5).setVerticalAlignment(DocumentApp.VerticalAlignment.TOP);
      if (o.w && o.w[j]) cell.setWidth(o.w[j]);
      if (Array.isArray(v)) {
        cell.clear();
        v.forEach(function (pair, k) {
          var p = k === 0 ? cell.getChild(0).asParagraph() : cell.appendParagraph('');
          p.setText(pair[0] + pair[1]); p.setSpacingAfter(5).setFontFamily('Arial').setFontSize(9.5).setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY).setLineSpacing(1.05);
          var tx = p.editAsText(); tx.setBold(false); if (pair[0]) tx.setBold(0, pair[0].length - 1, true);
        });
      } else cell.editAsText().setFontFamily('Arial').setFontSize(9.5);
      if (kepala) { cell.setBackgroundColor(WARNA_KEPALA); cell.editAsText().setBold(true).setForegroundColor('#FFFFFF').setFontSize(9); if (!o.kiriKepala) cell.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER); }
      else if (i === o.emas || i === o.jum) { cell.setBackgroundColor(WARNA_JUMLAH); cell.editAsText().setBold(true); }
      if (!kepala && o.tengah && o.tengah.indexOf(j) >= 0) cell.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      if (!kepala && o.tebal && o.tebal(i, j)) cell.editAsText().setBold(true);
    }
  }
  body.appendParagraph('').setSpacingAfter(2);
  return tb;
}
// Gambar dalam sel: satu gambar besar, atau dua sebaris jika lebih daripada satu.
function _imejSel_(cell, fileIds, lebar) {
  var p = null, n = 0, dua = fileIds.length > 1, w0 = dua ? (lebar - 6) / 2 : lebar, h0 = dua ? 78 : 160;
  fileIds.forEach(function (fid) {
    try {
      var blob = DriveApp.getFileById(fid).getBlob();
      if (!p || (dua && n % 2 === 0)) { p = n === 0 ? cell.getChild(0).asParagraph() : cell.appendParagraph(''); p.setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingAfter(4); }
      else p.appendText(' ');
      var im = p.appendInlineImage(blob), w = im.getWidth(), h = im.getHeight(), k = Math.min(w0 / w, h0 / h, 1);
      im.setWidth(Math.round(w * k)).setHeight(Math.round(h * k)); n++;
    } catch (e) {}
  });
}
// Carta bar bertindan NCR / Teguran (Charts service). Pulangkan null jika gagal.
function _carta_(judul, rows) {
  try {
    var dt = Charts.newDataTable().addColumn(Charts.ColumnType.STRING, '').addColumn(Charts.ColumnType.NUMBER, 'NCR').addColumn(Charts.ColumnType.NUMBER, 'Teguran');
    rows.forEach(function (r) { dt.addRow([String(r[0]).length > 42 ? String(r[0]).slice(0, 40) + '…' : String(r[0]), r[1], r[2]]); });
    return Charts.newBarChart().setDataTable(dt.build()).setStacked().setColors(['#D64541', '#F0A830']).setTitle(judul)
      .setLegendPosition(Charts.Position.BOTTOM).setDimensions(640, 70 + rows.length * 30)
      .setOption('chartArea', { left: 250, top: 30, width: 330, height: rows.length * 30 - 10 })
      .setOption('titleTextStyle', { fontSize: 12, bold: true }).setOption('hAxis', { minValue: 0, format: '0' })
      .build().getAs('image/png').setName('carta.png');
  } catch (e) { return null; }
}
function _sisipCarta_(body, blob) {
  if (!blob) return;
  var p = body.appendParagraph(''); p.setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingAfter(6);
  var im = p.appendInlineImage(blob), k = Math.min(470 / im.getWidth(), 1);
  im.setWidth(Math.round(im.getWidth() * k)).setHeight(Math.round(im.getHeight() * k));
}
// Ringkasan tema dalam ayat: tiga atau empat penemuan pertama, ringkas.
function _ayatTema_(tema, all) {
  var f = all.filter(function (x) { return (x.tema || 'Lain-lain') === tema.nama && !_isGood_(x.kategori); }).slice(0, 4).map(function (x) {
    var s = String(x.penemuan || '').split(/[.;:]/)[0].trim(); if (s.length > 80) s = s.slice(0, 78).replace(/\s+\S*$/, '') + '…';
    return s.charAt(0).toLowerCase() + s.slice(1);
  }).filter(String);
  if (!f.length) return '';
  return 'Melibatkan ' + (f.length > 1 ? f.slice(0, -1).join(', ') + ' serta ' + f[f.length - 1] : f[0]) + '.';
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
    _p_(b, '', { after: 150 });
    ['AUDIT TEKNIKAL', t.nama.toUpperCase(), a.fasiliti.toUpperCase()].forEach(function (l) { _p_(b, l, { b: true, sz: 16, al: AL.CENTER, after: 6 }); });
    _p_(b, M.tarikh.toUpperCase(), { b: true, sz: 13, al: AL.CENTER, before: 14, after: 22 });
    M.G.forEach(function (g) { _p_(b, g.nama.toUpperCase(), { b: true, sz: 11, al: AL.CENTER, after: 3 }); });
    b.appendPageBreak();

    // Ringkasan
    _p_(b, 'RINGKASAN PENEMUAN', { b: true, sz: 11, after: 8 });
    var hdr = ['PERKHIDMATAN', 'NCR', 'TEGURAN'].concat(hasP ? ['PEMERHATIAN'] : []).concat(hasG ? ['GOOD PRACTICE'] : []).concat(['JUMLAH']);
    var baris = function (n, x) { return [n, String(x.ncr), String(x.teg)].concat(hasP ? [String(x.pem)] : []).concat(hasG ? [String(x.good)] : []).concat([String(x.jum)]); };
    var rr = [hdr].concat(M.per.map(function (p) { return baris(p.nama.toUpperCase(), p); })).concat([baris('JUMLAH', c)]);
    var ten = []; for (var k = 1; k < hdr.length; k++) ten.push(k);
    _jadual_(b, rr, { hdr: 1, jum: rr.length - 1, tengah: ten, kiriKepala: false, w: [250].concat(ten.map(function () { return Math.round(250 / ten.length); })) });

    // Analisa
    _p_(b, 'ANALISA DAN RUMUSAN PENEMUAN', { b: true, sz: 13, before: 10, after: 8 });
    _p_(b, '1. Rumusan Eksekutif', { b: true, c: WARNA_SUB, after: 4 });
    M.rumusan.forEach(function (p) { _p_(b, p, { al: AL.JUSTIFY }); });
    _p_(b, '2. Analisa Mengikut Tema', { b: true, c: WARNA_SUB, before: 6, after: 4 });
    _sisipCarta_(b, _carta_('Bilangan penemuan mengikut tema', M.temaL.map(function (x) { return [x.nama, x.ncr, x.teg]; })));
    _jadual_(b, [['TEMA', 'NCR', 'TEGURAN', 'JUMLAH', 'NO. PENEMUAN']].concat(M.temaL.map(function (x) { return [x.nama, String(x.ncr), String(x.teg), String(x.jum), x.no.join(', ')]; })), { hdr: 1, tengah: [1, 2, 3], w: [150, 45, 60, 55, 190] });
    M.temaL.forEach(function (x) { var ay = _ayatTema_(x, M.all); if (ay) _bintik_(b, x.nama + ' (' + x.jum + '): ', ay); });
    _p_(b, '3. Analisa Mengikut Lokasi', { b: true, c: WARNA_SUB, before: 8, after: 4 });
    if (M.lokL.length) {
      _sisipCarta_(b, _carta_('Bilangan penemuan mengikut lokasi', M.lokL.slice(0, 10).map(function (x) { return [x.nama, x.ncr, x.teg]; })));
      var pc = function (n) { return c.jum ? Math.round(n / (c.jum) * 100) : 0; };
      M.lokL.slice(0, 3).forEach(function (x) { _bintik_(b, '', x.nama + ' mencatatkan ' + x.jum + ' penemuan (' + pc(x.jum) + '%)' + (x.ncr ? ', dan ' + x.ncr + ' daripadanya adalah NCR.' : ', kesemuanya teguran.')); });
      var lain = M.lokL.slice(3);
      if (lain.length) _bintik_(b, '', 'Lokasi lain (' + lain.map(function (x) { return x.nama; }).join(', ') + ') mencatatkan ' + lain.reduce(function (s, x) { return s + x.jum; }, 0) + ' penemuan secara keseluruhan.');
    }
    _p_(b, '4. Penemuan Keutamaan Tinggi', { b: true, c: WARNA_SUB, before: 8, after: 4 });
    if (M.pri.length) {
      _p_(b, 'Penemuan berikut melibatkan risiko keselamatan kepada pesakit, kakitangan atau operasi dan perlu diambil tindakan segera:', { al: AL.JUSTIFY });
      _jadual_(b, [['NO.', 'PENEMUAN', 'LOKASI', 'PERKHIDMATAN']].concat(M.pri.map(function (f) { return [String(f.no), f.penemuan, f.lokasiN, f.perkhidmatan]; })), { hdr: 1, tengah: [0, 3], w: [35, 270, 110, 85] });
    } else _p_(b, 'Tiada penemuan ditandakan sebagai keutamaan tinggi.');
    _p_(b, '5. Kesimpulan dan Syor', { b: true, c: WARNA_SUB, before: 8, after: 4 });
    M.syor.forEach(function (s) { _bintik_(b, '', s); });
    if (M.good.length) {
      _p_(b, '6. Amalan Baik (Good Practice)', { b: true, c: WARNA_SUB, before: 8, after: 4 });
      M.good.forEach(function (f) { _bintik_(b, '', f.penemuan + ' (' + f.lokasiN + ')'); });
    }
    b.appendPageBreak();

    // Terperinci
    _p_(b, 'MAKLUMAT PENEMUAN TERPERINCI', { b: true, sz: 11, after: 8 });
    var W = [80, 235, 190];
    M.G.forEach(function (g, gi) {
      // Baris emas nama perkhidmatan: jadual satu sel selebar jadual (sel bergabung tidak dipaparkan dengan betul dalam PDF/Word).
      var te = b.appendTable([['PERKHIDMATAN: ' + g.nama.toUpperCase()]]);
      te.setBorderWidth(0.75).setBorderColor('#000000');
      var ce = te.getRow(0).getCell(0);
      te.setColumnWidth(0, W[0] + W[1] + W[2]);
      ce.setBackgroundColor(WARNA_JUMLAH).setPaddingTop(4).setPaddingBottom(4).setPaddingLeft(5);
      ce.editAsText().setFontFamily('Arial').setFontSize(9.5).setBold(true);
      var sela = b.appendParagraph(''); sela.setSpacingAfter(0).setSpacingBefore(0).setLineSpacing(0.5); sela.editAsText().setFontSize(1);
      var rows = [['KAWASAN / SKOP / ISU', 'PEMERHATIAN & KOMEN', 'GAMBAR (JIKA ADA)']];
      g.items.forEach(function (f) { rows.push([f.lokasiN, _baris3_(f, t), '']); });
      var tb = _jadual_(b, rows, { hdr: 1, w: W });
      for (var i = 1; i < rows.length; i++) tb.getRow(i).getCell(0).editAsText().setBold(true);
      g.items.forEach(function (f, i) {
        var ids = G.filter(function (x) { return x.penemuanId === f.id; }).map(function (x) { return x.fileId; });
        if (ids.length) _imejSel_(tb.getRow(i + 1).getCell(2), ids, 178);
      });
      if (gi < M.G.length - 1) b.appendPageBreak();
    });

    // Pasukan
    var pas = String(a.pasukan || '').split('\n').map(function (l) { return l.trim(); }).filter(String).map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); });
    if (pas.length) {
      b.appendPageBreak();
      _p_(b, 'LAMPIRAN: PASUKAN AUDIT', { b: true, sz: 11, after: 8 });
      _jadual_(b, [['BIL', 'NAMA', 'JAWATAN / PTJ', 'PERANAN']].concat(pas.map(function (r, i) { return [String(i + 1), r[0] || '', r[1] || '', r[2] || '']; })), { hdr: 1, tengah: [0], w: [35, 190, 190, 90] });
    }
    doc.saveAndClose();
    _setFasa_(row, function (f) { if (!(f.analisa && f.analisa.ok) && !(f.analisa && f.analisa.batal)) f.analisa = { ok: true, auto: true, tarikh: _hariIni_() }; });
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
    _SZ_ = 11;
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

/* ======================= PEMBENTANGAN & BORANG (Google Slides) ======================= */

var WN = { navy: '#14213D', kad: '#22325A', emas: '#F5A800', merah: '#D64541', oren: '#E8930C', biru: '#AFC0DD', latar: '#F3F4F8', putih: '#FFFFFF',
  teks: '#1B2336', kelabu: '#6B7280', garis: '#E1E5EC', hijau: '#2E9E6A', hijauM: '#F1FAF5', pem: '#2F6FB2' };
var FON = 'Calibri';
function _wKat_(k) { return _isNcr_(k) ? WN.merah : /pemerhatian/i.test(k) ? WN.pem : _isGood_(k) ? WN.hijau : WN.oren; }
function _fdp_(s) { var d = _pd_(s); return d ? ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear() : ''; }
function _latar_(sl, w) { sl.getBackground().setSolidFill(w); }
function _kotak_(sl, x, y, w, h, isi, garis, bentuk) {
  var s = sl.insertShape(bentuk || SlidesApp.ShapeType.ROUND_RECTANGLE, x, y, w, h);
  if (isi) s.getFill().setSolidFill(isi); else s.getFill().setTransparent();
  if (garis) { s.getBorder().getLineFill().setSolidFill(garis); s.getBorder().setWeight(0.75); } else s.getBorder().setTransparent();
  return s;
}
function _gayaT_(st, o) { st.setFontFamily(FON).setFontSize(o.sz || 10).setBold(!!o.b).setItalic(!!o.i).setForegroundColor(o.c || WN.teks); }
function _teks_(sl, str, x, y, w, h, o) {
  o = o || {}; str = String(str == null ? '' : str) || ' ';
  var s = sl.insertTextBox(str, x, y, w, h), tr = s.getText();
  _gayaT_(tr.getTextStyle(), o);
  if (o.al) tr.getParagraphStyle().setParagraphAlignment(o.al);
  if (o.va) s.setContentAlignment(o.va);
  return s;
}
// Teks berbilang gaya dalam satu kotak: segs = [[teks, gaya], ...]
function _kaya_(sl, segs, x, y, w, h, al) {
  segs = segs.filter(function (z) { return z[0]; });
  var full = segs.map(function (z) { return z[0]; }).join('') || ' ';
  var s = sl.insertTextBox(full, x, y, w, h), tr = s.getText(), pos = 0;
  segs.forEach(function (z) { var n = z[0].length; _gayaT_(tr.getRange(pos, pos + n).getTextStyle(), z[1] || {}); pos += n; });
  if (al) tr.getParagraphStyle().setParagraphAlignment(al);
  return s;
}
function _lencana_(sl, teks, x, y, w, h, isi, o) {
  var s = _kotak_(sl, x, y, w, h, isi, null);
  s.getText().setText(teks); _gayaT_(s.getText().getTextStyle(), o || { sz: 8, b: true, c: WN.putih });
  s.getText().getParagraphStyle().setParagraphAlignment(SlidesApp.ParagraphAlignment.CENTER);
  s.setContentAlignment(SlidesApp.ContentAlignment.MIDDLE);
  return s;
}
function _garis_(sl, x1, y1, x2, y2, w, tebal) {
  var l = sl.insertLine(SlidesApp.LineCategory.STRAIGHT, x1, y1, x2, y2);
  l.getLineFill().setSolidFill(w || WN.garis); l.setWeight(tebal || 0.75); return l;
}
function _kaki_(sl, X, no, gelap) {
  _teks_(sl, X.kaki, 20, 383, 560, 14, { sz: 6.5, c: gelap ? WN.biru : WN.kelabu });
  _teks_(sl, String(no), 640, 383, 60, 14, { sz: 6.5, c: gelap ? WN.biru : WN.kelabu, al: SlidesApp.ParagraphAlignment.END });
}
function _gambarGrid_(sl, ids, x, y, w, h, maks) {
  ids = ids.slice(0, maks || 6); var n = ids.length; if (!n) return;
  var cols = n === 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), gap = 5;
  var cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows;
  ids.forEach(function (fid, i) {
    try {
      var im = sl.insertImage(DriveApp.getFileById(fid).getBlob());
      var iw = im.getWidth(), ih = im.getHeight(), k = Math.min(cw / iw, ch / ih);
      var c = i % cols, r = Math.floor(i / cols);
      im.setWidth(iw * k).setHeight(ih * k).setLeft(x + c * (cw + gap) + (cw - iw * k) / 2).setTop(y + r * (ch + gap) + (ch - ih * k) / 2);
    } catch (e) {}
  });
}
function _kepalaPen_(sl, X, f, g) {
  var b = sl.insertShape(SlidesApp.ShapeType.ELLIPSE, 20, 16, 28, 28);
  b.getFill().setSolidFill(WN.emas); b.getBorder().setTransparent();
  b.getText().setText(String(f.no)); _gayaT_(b.getText().getTextStyle(), { sz: 11, b: true, c: WN.navy });
  b.getText().getParagraphStyle().setParagraphAlignment(SlidesApp.ParagraphAlignment.CENTER); b.setContentAlignment(SlidesApp.ContentAlignment.MIDDLE);
  _teks_(sl, 'PERKHIDMATAN: ' + g.nama.toUpperCase(), 54, 12, 520, 14, { sz: 6.5, b: true, c: WN.kelabu });
  _teks_(sl, f.lokasiN, 54, 23, 520, 22, { sz: 13, b: true, c: WN.navy });
  _lencana_(sl, String(f.kategori).toUpperCase(), 602, 20, 98, 20, _wKat_(f.kategori));
}
function _label_(sl, teks, x, y, w, c) { return _teks_(sl, teks, x, y, w, 14, { sz: 6.5, b: true, c: c || WN.kelabu }); }

// --- Pembentangan ---
function _sCover_(sl, X, P, no) {
  var a = X.a, t = X.t, c = X.M.c;
  _latar_(sl, WN.navy);
  _teks_(sl, 'LAPORAN AUDIT TEKNIKAL', 54, 66, 560, 18, { sz: 10, b: true, c: WN.emas });
  _teks_(sl, t.nama, 54, 84, 620, 42, { sz: 26, b: true, c: WN.putih });
  _teks_(sl, a.fasiliti + ', Pulau Pinang', 54, 124, 620, 28, { sz: 17, c: WN.biru });
  _teks_(sl, 'Tarikh audit: ' + X.M.tarikh, 54, 162, 500, 20, { sz: 11, c: WN.putih });
  var kad = [[c.jum, 'Jumlah penemuan', WN.emas], [c.ncr, 'NCR', WN.merah], [c.teg, 'Teguran', WN.oren]];
  if (c.pem) kad.push([c.pem, 'Pemerhatian', WN.biru]);
  if (c.good) kad.push([c.good, 'Good practice', WN.hijau]);
  kad.forEach(function (k, i) {
    var x = 54 + i * 132;
    _kotak_(sl, x, 230, 120, 84, WN.kad, null);
    _teks_(sl, String(k[0]), x + 8, 238, 104, 40, { sz: 28, b: true, c: k[2] });
    _teks_(sl, k[1], x + 8, 280, 104, 20, { sz: 10, c: WN.putih });
  });
  _teks_(sl, X.M.G.map(function (g) { return g.kod; }).join('  ·  '), 54, 334, 600, 18, { sz: 9, c: WN.biru });
  _kaki_(sl, X, no, true);
}
function _sRingkasan_(sl, X, P, no) {
  var M = X.M, c = M.c, per = M.per, hasP = c.pem > 0;
  _latar_(sl, WN.latar);
  _teks_(sl, 'Ringkasan penemuan', 26, 16, 600, 28, { sz: 18, b: true, c: WN.teks });
  var ps = per.slice().sort(function (x, y) { return y.jum - x.jum; });
  _teks_(sl, c.jum + ' penemuan merangkumi ' + per.length + ' perkhidmatan' + (ps[0] ? '; ' + ps[0].kod + ' mencatatkan bilangan tertinggi.' : '.'), 26, 44, 640, 18, { sz: 9, c: WN.kelabu });
  var rh = Math.min(28, 250 / (per.length + 2)), top = 78, h = rh * (per.length + 2) + 14;
  _kotak_(sl, 26, top, 668, h, WN.putih, WN.garis);
  var kol = [['NCR', 'ncr', WN.merah], ['TEGURAN', 'teg', WN.oren]].concat(hasP ? [['PEMERHATIAN', 'pem', WN.pem]] : []).concat([['JUMLAH', 'jum', WN.teks]]);
  var xk = function (i) { return 676 - (kol.length - i) * 56; };
  var y0 = top + 8;
  _label_(sl, 'PERKHIDMATAN', 38, y0 + rh / 2 - 7, 200);
  kol.forEach(function (k, i) { _teks_(sl, k[0], xk(i), y0 + rh / 2 - 7, 56, 14, { sz: 6, b: true, c: WN.kelabu, al: SlidesApp.ParagraphAlignment.CENTER }); });
  var mx = Math.max.apply(null, per.map(function (p) { return p.jum; }).concat([1])), bw = xk(0) - 340;
  per.forEach(function (p, i) {
    var y = y0 + rh * (i + 1), m = y + rh / 2;
    _lencana_(sl, p.kod, 38, m - 8, 50, 16, WN.navy, { sz: 6.5, b: true, c: WN.putih });
    _teks_(sl, p.nama.replace(/\s*\([^)]*\)\s*$/, ''), 94, m - 8, 230, 16, { sz: 8.5, c: WN.teks });
    _kotak_(sl, 330, m - 4, bw, 8, '#ECEEF3', null, SlidesApp.ShapeType.RECTANGLE);
    if (p.ncr) _kotak_(sl, 330, m - 4, bw * p.ncr / mx, 8, WN.merah, null, SlidesApp.ShapeType.RECTANGLE);
    if (p.teg + p.pem) _kotak_(sl, 330 + bw * p.ncr / mx, m - 4, bw * (p.teg + p.pem) / mx, 8, WN.oren, null, SlidesApp.ShapeType.RECTANGLE);
    kol.forEach(function (k, j) { _teks_(sl, String(p[k[1]]), xk(j), m - 8, 56, 16, { sz: 9, b: true, c: k[2], al: SlidesApp.ParagraphAlignment.CENTER }); });
  });
  var yt = y0 + rh * (per.length + 1);
  _garis_(sl, 38, yt, 682, yt, WN.garis);
  _teks_(sl, 'JUMLAH', 94, yt + rh / 2 - 8, 200, 16, { sz: 8.5, b: true });
  kol.forEach(function (k, j) { _teks_(sl, String(c[k[1]]), xk(j), yt + rh / 2 - 8, 56, 16, { sz: 9, b: true, c: k[2], al: SlidesApp.ParagraphAlignment.CENTER }); });
  _kaki_(sl, X, no);
}
function _sServis_(sl, X, P, no) {
  var g = P.g, x = _kira_(g.items), nm = g.nama.replace(/\s*\(([^)]*)\)\s*$/, '');
  _latar_(sl, WN.navy);
  _teks_(sl, 'PERKHIDMATAN', 54, 140, 400, 16, { sz: 9, b: true, c: WN.emas });
  _teks_(sl, nm, 54, 156, 620, 32, { sz: 22, b: true, c: WN.putih });
  _teks_(sl, '(' + g.kod + ')', 54, 188, 400, 18, { sz: 11, c: WN.biru });
  var k = [[x.jum, 'penemuan', WN.emas], [x.ncr, 'NCR', WN.merah], [x.teg, 'Teguran', WN.oren]];
  if (x.pem) k.push([x.pem, 'Pemerhatian', WN.biru]);
  k.forEach(function (z, i) { _teks_(sl, String(z[0]), 54 + i * 90, 232, 85, 34, { sz: 24, b: true, c: z[2] }); _teks_(sl, z[1], 54 + i * 90, 266, 85, 16, { sz: 9, c: WN.putih }); });
  _kaki_(sl, X, no, true);
}
function _sPen_(sl, X, P, no) {
  var f = P.f, g = P.g, t = X.t, panjang = (f.penemuan + f.implikasi + f.cadangan).length > 650;
  _latar_(sl, WN.latar);
  _kepalaPen_(sl, X, f, g);
  _kotak_(sl, 20, 54, 100, 322, WN.putih, WN.garis);
  _label_(sl, 'KAWASAN / SKOP / ISU', 24, 60, 94);
  _teks_(sl, f.lokasiN, 24, 74, 94, 60, { sz: 9, b: true });
  _kotak_(sl, 128, 54, 262, 322, WN.putih, WN.garis);
  _label_(sl, 'PEMERHATIAN & KOMEN', 132, 60, 250);
  var good = _isGood_(f.kategori), s1 = panjang ? 8.5 : 10, s2 = panjang ? 7.5 : 8.5;
  _kaya_(sl, [[String(f.kategori).toUpperCase() + '\n', { sz: 7, b: true, c: _wKat_(f.kategori) }], [f.penemuan + '\n', { sz: s1, b: true }],
    [f.implikasi ? '\n' + (good ? 'CATATAN' : 'IMPLIKASI') + '\n' : '', { sz: 6.5, b: true, c: WN.kelabu }], [f.implikasi ? f.implikasi + '\n' : '', { sz: s2 }],
    [!good && f.cadangan ? '\nCADANGAN PEMBAIKAN\n' : '', { sz: 6.5, b: true, c: WN.kelabu }], [!good && f.cadangan ? f.cadangan : '', { sz: s2 }]], 132, 74, 254, t.deduction ? 236 : 296);
  if (t.deduction && !good) {
    _kotak_(sl, 136, 318, 246, 50, WN.latar, null);
    _label_(sl, 'CADANGAN DEDUCTION', 140, 321, 240);
    _teks_(sl, f.deduction || ' ', 140, 334, 238, 32, { sz: 8 });
  }
  _kotak_(sl, 398, 54, 302, 322, WN.putih, WN.garis);
  _label_(sl, 'GAMBAR', 402, 60, 280);
  var ids = X.gb[f.id] || [];
  if (ids.length) _gambarGrid_(sl, ids, 406, 78, 286, 290, 6); else _teks_(sl, 'Tiada gambar', 406, 200, 286, 20, { sz: 9, i: true, c: WN.kelabu, al: SlidesApp.ParagraphAlignment.CENTER });
  _kaki_(sl, X, no);
}
function _sSenarai_(sl, X, P, no) {
  _latar_(sl, WN.latar);
  _teks_(sl, P.tajuk, 26, 16, 640, 28, { sz: 18, b: true });
  _kotak_(sl, 26, 56, 668, 318, WN.putih, WN.garis);
  var segs = [], n = P.baris.length, pj = P.baris.join('').length;
  var sz = P.sz || (n <= 5 && pj < 700 ? 15 : n <= 8 && pj < 1000 ? 13 : n <= 11 && pj < 1300 ? 12 : 10.5);
  P.baris.forEach(function (b, i) { segs.push([(i ? '\n' : '') + (P.nombor ? (i + 1) + '.  ' : '•  '), { sz: sz, b: true, c: WN.navy }]); segs.push([b, { sz: sz }]); });
  var kt = _kaya_(sl, segs, 40, 68, 640, 296);
  kt.getText().getParagraphStyle().setSpaceBelow(sz * 0.55).setLineSpacing(105);
  _kaki_(sl, X, no);
}

// --- Borang maklum balas ---
function _bCover_(sl, X, P, no) {
  var a = X.a, t = X.t, c = X.M.c;
  _latar_(sl, WN.navy);
  _teks_(sl, 'BORANG MAKLUM BALAS PENUTUPAN PENEMUAN', 54, 50, 560, 16, { sz: 9, b: true, c: WN.emas });
  _teks_(sl, 'Audit Teknikal ' + t.nama, 54, 66, 620, 30, { sz: 20, b: true, c: WN.putih });
  _teks_(sl, a.fasiliti + ', Pulau Pinang', 54, 96, 620, 20, { sz: 12, c: WN.biru });
  var bil = c.jum + ' (' + c.ncr + ' NCR, ' + c.teg + ' Teguran' + (c.pem ? ', ' + c.pem + ' Pemerhatian' : '') + ')';
  [['TARIKH AUDIT', _fdp_(a.tarikhMula) + (a.tarikhAkhir && a.tarikhAkhir !== a.tarikhMula ? ' - ' + _fdp_(a.tarikhAkhir) : '')], ['TEMPOH PENUTUPAN', X.tempoh + ' hari (sasaran ' + _fdp_(X.sasaran) + ')'], ['BILANGAN PENEMUAN', bil]].forEach(function (r, i) {
    _teks_(sl, r[0], 54, 132 + i * 34, 400, 12, { sz: 6.5, b: true, c: WN.biru });
    _teks_(sl, r[1], 54, 143 + i * 34, 500, 18, { sz: 11, c: WN.putih });
  });
  _kotak_(sl, 54, 244, 612, 96, WN.kad, null);
  _kaya_(sl, [['ARAHAN KEPADA SYARIKAT\n', { sz: 8, b: true, c: WN.emas }],
    ['1. Isi tarikh sebenar pembaikan, tindakan yang diambil dan masukkan gambar selepas pembaikan bagi setiap penemuan.\n2. Kemas kini status dalam Jadual Pemantauan Status.\n3. Kemukakan borang yang lengkap kepada ' + X.pengesah + ' untuk pengesahan penutupan.', { sz: 9, c: WN.putih }]], 64, 252, 592, 84);
  _kaki_(sl, X, no, true);
}
function _bJadual_(sl, X, P, no) {
  _latar_(sl, WN.latar);
  _teks_(sl, 'Jadual pemantauan status penutupan', 22, 10, 640, 26, { sz: 16, b: true });
  _teks_(sl, 'Bahagian ' + P.i + ' / ' + P.n + '  ·  Lajur "Tarikh siap" dan "Status" diisi oleh syarikat dan disahkan oleh ' + X.pengesahPendek, 22, 34, 660, 16, { sz: 7.5, c: WN.kelabu });
  var hdr = ['NO.', 'PERKHIDMATAN', 'LOKASI', 'PENEMUAN', 'JENIS', 'TARIKH SASARAN', 'TARIKH SIAP', 'STATUS'], W = [28, 62, 96, 246, 48, 62, 62, 72];
  var x0 = 22, y = 54, rh = 23, hh = 20;
  var sel = function (txt, x, w, h, isi, o) {
    var c = sl.insertShape(SlidesApp.ShapeType.RECTANGLE, x, y, w, h);
    c.getFill().setSolidFill(isi); c.getBorder().getLineFill().setSolidFill('#C9CED8'); c.getBorder().setWeight(0.5);
    c.getText().setText(txt || ' '); _gayaT_(c.getText().getTextStyle(), o);
    c.getText().getParagraphStyle().setParagraphAlignment(o.tengah ? SlidesApp.ParagraphAlignment.CENTER : SlidesApp.ParagraphAlignment.START);
    c.setContentAlignment(SlidesApp.ContentAlignment.MIDDLE);
  };
  var x = x0; hdr.forEach(function (h, j) { sel(h, x, W[j], hh, WN.navy, { sz: 6, b: true, c: WN.putih, tengah: true }); x += W[j]; });
  y += hh;
  P.items.forEach(function (f) {
    var p = String(f.penemuan || ''); if (p.length > 95) p = p.slice(0, 93).replace(/\s+\S*$/, '') + '…';
    var v = [String(f.no), f.perkhidmatan, f.lokasiN, p, f.kategori, _fdp_(X.sasaran), '', ''];
    x = x0; v.forEach(function (z, j) { sel(z, x, W[j], rh, WN.putih, { sz: 6.5, b: j === 4, c: j === 4 ? _wKat_(f.kategori) : WN.teks, tengah: j !== 2 && j !== 3 }); x += W[j]; });
    y += rh;
  });
  _kaki_(sl, X, no);
}
function _bPen_(sl, X, P, no) {
  var f = P.f, g = P.g, hijau = SlidesApp.DashStyle.DASH;
  _latar_(sl, WN.latar);
  _kepalaPen_(sl, X, f, g);
  _kotak_(sl, 20, 52, 222, 164, WN.putih, WN.garis);
  _label_(sl, 'BUTIRAN PENEMUAN', 24, 57, 214);
  var pj = (f.penemuan + f.cadangan).length > 380;
  _kaya_(sl, [[f.penemuan + '\n', { sz: pj ? 7.5 : 8.5, b: true }], [f.cadangan ? '\nCADANGAN PEMBAIKAN\n' : '', { sz: 6, b: true, c: WN.kelabu }], [f.cadangan || '', { sz: pj ? 7 : 8 }]], 24, 70, 214, 144);
  _kotak_(sl, 250, 52, 222, 164, WN.putih, WN.garis);
  _label_(sl, 'GAMBAR SEMASA AUDIT', 254, 57, 214);
  var ids = X.gb[f.id] || [];
  if (ids.length) _gambarGrid_(sl, ids, 256, 72, 210, 138, 6); else _teks_(sl, 'Tiada gambar', 256, 130, 210, 20, { sz: 8, i: true, c: WN.kelabu, al: SlidesApp.ParagraphAlignment.CENTER });
  var k3 = _kotak_(sl, 480, 52, 220, 164, WN.hijauM, WN.hijau); k3.getBorder().setDashStyle(hijau);
  _label_(sl, 'GAMBAR SELEPAS PEMBAIKAN', 484, 57, 212, WN.hijau);
  _teks_(sl, 'Diisi oleh syarikat:\nmasukkan gambar selepas pembaikan / penambahbaikan di sini', 490, 116, 200, 40, { sz: 7, i: true, c: WN.kelabu, al: SlidesApp.ParagraphAlignment.CENTER });
  // Baris bawah
  _kotak_(sl, 20, 224, 222, 152, WN.putih, WN.garis);
  _label_(sl, 'TARIKH', 24, 229, 214);
  _kaya_(sl, [['Tarikh penemuan\n', { sz: 6.5, c: WN.kelabu }], [_fdp_(X.a.tarikhMula) + '\n', { sz: 9.5, b: true }], ['Tempoh penutupan\n', { sz: 6.5, c: WN.kelabu }], [X.tempoh + ' hari\n', { sz: 9.5, b: true }],
    ['Tarikh sasaran penutupan\n', { sz: 6.5, c: WN.kelabu }], [_fdp_(X.sasaran), { sz: 9.5, b: true }]], 24, 241, 214, 96);
  _teks_(sl, 'Tarikh sebenar pembaikan / penambahbaikan', 24, 336, 214, 12, { sz: 6.5, c: WN.kelabu });
  var tb = _kotak_(sl, 28, 350, 206, 20, null, WN.hijau, SlidesApp.ShapeType.RECTANGLE); tb.getBorder().setDashStyle(hijau);
  var k5 = _kotak_(sl, 250, 224, 222, 152, WN.hijauM, WN.hijau); k5.getBorder().setDashStyle(hijau);
  _label_(sl, 'MAKLUM BALAS SYARIKAT', 254, 229, 214, WN.hijau);
  _teks_(sl, 'Tindakan pembaikan / penambahbaikan yang telah diambil:', 254, 242, 214, 14, { sz: 7, c: WN.teks });
  [272, 290, 308, 326].forEach(function (y) { _garis_(sl, 260, y, 462, y, '#C9D3CE', 0.5); });
  _teks_(sl, 'Nama & jawatan wakil syarikat:', 254, 354, 214, 14, { sz: 7, c: WN.teks });
  _kotak_(sl, 480, 224, 220, 152, WN.putih, WN.navy).getBorder().setWeight(1.25);
  _kaya_(sl, [['PENGESAHAN ' + X.pengesahPendek.toUpperCase() + '\n', { sz: 6.5, b: true, c: WN.navy }], [X.a.fasiliti, { sz: 7, c: WN.kelabu }]], 484, 229, 212, 26);
  _teks_(sl, 'Status:', 486, 258, 40, 14, { sz: 7.5, b: true });
  _kotak_(sl, 524, 261, 8, 8, WN.putih, WN.teks, SlidesApp.ShapeType.RECTANGLE); _teks_(sl, 'Ditutup', 533, 257, 50, 14, { sz: 7.5 });
  _kotak_(sl, 590, 261, 8, 8, WN.putih, WN.teks, SlidesApp.ShapeType.RECTANGLE); _teks_(sl, 'Belum ditutup', 599, 257, 80, 14, { sz: 7.5 });
  ['Nama', 'Jawatan', 'Tandatangan & cop', 'Tarikh'].forEach(function (l, i) { var y = 282 + i * 22; _teks_(sl, l, 486, y, 80, 14, { sz: 7, c: WN.kelabu }); _garis_(sl, 568, y + 13, 690, y + 13, WN.kelabu, 0.5); });
  _kaki_(sl, X, no);
}

function _konteksSlaid_(a, t, M, G, jenis) {
  var gb = {}; G.forEach(function (x) { (gb[x.penemuanId] = gb[x.penemuanId] || []).push(x.fileId); });
  var f = a.fasa || {}, tempoh = +f.tempoh || +(a.surat && a.surat.tempoh) || 14;
  var asas = (f.maklum && f.maklum.ok && f.maklum.tarikh) || a.tarikhAkhir || a.tarikhMula;
  var psh = /PSH/i.test(t.kod);
  return { a: a, t: t, M: M, gb: gb, tempoh: tempoh, sasaran: f.tarikhTutup || _tambahHari_(asas, tempoh),
    pengesahPendek: psh ? 'Unit Kejuruteraan' : 'Pegawai Pemantau', pengesah: (psh ? 'Unit Kejuruteraan ' : 'Pegawai Pemantau ') + a.fasiliti,
    kaki: jenis === 'borang' ? 'Borang Maklum Balas Penutupan  ·  Audit Teknikal ' + t.kod + ' ' + a.fasiliti + '  ·  ' + M.tarikh : 'Audit Teknikal ' + t.kod + '  ·  ' + a.fasiliti + '  ·  ' + M.tarikh };
}
function _halaman_(X, jenis) {
  var M = X.M, P = [];
  if (jenis === 'borang') {
    P.push({ fn: _bCover_ });
    var all = M.all.filter(function (f) { return !_isGood_(f.kategori); }), n = Math.ceil(all.length / 12);
    for (var i = 0; i < n; i++) P.push({ fn: _bJadual_, items: all.slice(i * 12, i * 12 + 12), i: i + 1, n: n });
    M.G.forEach(function (g) { g.items.forEach(function (f) { if (!_isGood_(f.kategori)) P.push({ fn: _bPen_, f: f, g: g }); }); });
    return P;
  }
  P.push({ fn: _sCover_ }, { fn: _sRingkasan_ });
  M.G.forEach(function (g) { P.push({ fn: _sServis_, g: g }); g.items.forEach(function (f) { P.push({ fn: _sPen_, f: f, g: g }); }); });
  if (M.pri.length) P.push({ fn: _sSenarai_, tajuk: 'Penemuan keutamaan tinggi', baris: M.pri.slice(0, 12).map(function (f) { return 'No. ' + f.no + ' (' + f.perkhidmatan + ', ' + f.lokasiN + '): ' + f.penemuan; }) });
  P.push({ fn: _sSenarai_, tajuk: 'Kesimpulan dan syor', baris: M.syor, nombor: true });
  return P;
}
// Jana pembentangan (jenis = 'slaid') atau borang maklum balas (jenis = 'borang') sebagai Google Slides.
// Dijana berperingkat: setiap panggilan berhenti selepas ~4 minit dan memulangkan "seterusnya" untuk disambung.
function janaSlaid(token, auditId, jenis, mula) {
  try {
    var u = _session_(token), t0 = Date.now();
    jenis = jenis === 'borang' ? 'borang' : 'slaid'; mula = +mula || 0;
    var row = _cariBaris_(TAB.audit, auditId); if (!row) return { ok: false, message: 'Audit tidak dijumpai.' };
    var a = _auditObj_(_rows_(TAB.audit).filter(function (r) { return r._row === row; })[0]);
    var t = _jenis_(a.jenis), F = _penemuanAudit_(auditId);
    if (!F.length) return { ok: false, message: 'Belum ada penemuan.' };
    var M = _model_(a, F, t), X = _konteksSlaid_(a, t, M, _gambarAudit_(auditId), jenis), P = _halaman_(X, jenis);
    var col = jenis === 'slaid' ? 20 : 21, sh = _tab_(TAB.audit), id = String(sh.getRange(row, col).getValue() || ''), pr = null, lama = [];
    var nama = (jenis === 'slaid' ? 'Pembentangan Audit Teknikal ' : 'Borang Maklum Balas Penutupan Penemuan ') + t.kod + ' ' + a.fasiliti;
    if (mula === 0) {
      if (id) { try { pr = SlidesApp.openById(id); } catch (e) { pr = null; } }
      if (!pr) { pr = SlidesApp.create(nama); id = pr.getId(); try { DriveApp.getFileById(id).moveTo(_folderAudit_(a.id, row)); } catch (e) {} sh.getRange(row, col).setValue(id); }
      else pr.setName(nama);
      lama = pr.getSlides();
    } else pr = SlidesApp.openById(id);
    var i = mula;
    for (; i < P.length; i++) {
      if (i > mula && Date.now() - t0 > 230000) break;
      var sl = pr.appendSlide(SlidesApp.PredefinedLayout.BLANK);
      P[i].fn(sl, X, P[i], i + 1);
      if (lama.length) { lama.forEach(function (s) { s.remove(); }); lama = []; }
    }
    pr.saveAndClose();
    var siap = i >= P.length;
    if (siap) _log_(u.emel, auditId, jenis === 'slaid' ? 'Jana pembentangan' : 'Jana borang maklum balas', P.length + ' slaid');
    var b = 'https://docs.google.com/presentation/d/' + id;
    return { ok: true, id: id, selesai: siap, seterusnya: i, jumlah: P.length, url: b + '/edit', pptx: b + '/export/pptx', pdf: b + '/export/pdf' };
  } catch (e) { return _err_(e); }
}

/* ======================= BORANG PSK 9.1 (NCR) ======================= */

// Singkatan fasiliti untuk no. laporan, cth. "Klinik Kesihatan Bukit Bendera" -> "KKBB".
function _singkatan_(n) {
  return String(n || '').split(/[\s\-\/]+/).filter(function (w) { return w && !/^(dan|di|&)$/i.test(w); })
    .map(function (w) { return /^[A-Z0-9]{2,5}$/.test(w) ? w : w.charAt(0).toUpperCase(); }).join('') || 'FAS';
}
var _blobTtd_ = function (id) { return DriveApp.getFileById(id).getBlob(); };
function _tanda_(ya) { return ya ? '☑' : '☐'; }
// Satu Borang PSK 9.1 (Versi 3.0) bagi setiap NCR, diisi automatik daripada data audit.
function _ncrHalaman_(b, X, f, bil, oleh) {
  var a = X.a, t = X.t, AL = DocumentApp.HorizontalAlignment, W = 515;
  var thn = (_pd_(a.tarikhMula) || new Date()).getFullYear();
  var noLap = 'NCR/' + _singkatan_(a.fasiliti) + '/' + thn + '/' + ('00' + bil).slice(-3);
  var sv = String(f.perkhidmatan || '').toUpperCase(), fems = /FEMS/.test(sv), cls = /CLS/.test(sv);
  var masa = f.createdAt ? Utilities.formatDate(new Date(f.createdAt), 'Asia/Kuala_Lumpur', 'h:mm a') : '';
  var tarikhMasa = _fdp_(a.tarikhMula) + (masa ? ', ' + masa : '');
  var gb = X.gb[f.id] || [];

  var kep = _jadual_(b, [['SEKTOR OPERASI KLINIK\nBAHAGIAN PERKHIDMATAN KEJURUTERAAN\nKEMENTERIAN KESIHATAN MALAYSIA', 'Versi : 3.0\nNo. Dokumen : PSK/9.1\nTarikh Kuatkuasa : September 2022']], { w: [340, 175] });
  kep.getRow(0).getCell(0).editAsText().setBold(true).setFontSize(9.5);
  kep.getRow(0).getCell(1).editAsText().setFontSize(8.5);
  _p_(b, 'NON CONFORMANCE REPORT (NCR)', { b: true, sz: 13, al: AL.CENTER, after: 2 });
  _p_(b, 'REPORT NO : ' + noLap, { b: true, sz: 10, al: AL.CENTER, after: 6 });

  var butiran = f.penemuan + (f.implikasi ? '\n\nImplikasi: ' + f.implikasi : '') + (f.cadangan ? '\n\nTindakan dikehendaki: ' + f.cadangan : '');
  var tb = _jadual_(b, [
    [[['Projek : ', 'PERKHIDMATAN SOKONGAN KLINIK (PSK) KEMENTERIAN KESIHATAN MALAYSIA DI NEGERI PULAU PINANG']]],
    [[['Kod Servis : ', _tanda_(fems) + ' FEMS     ' + _tanda_(cls) + ' CLS     ' + _tanda_(!fems && !cls) + ' LAIN-LAIN' + (!fems && !cls && f.perkhidmatan ? ' (' + f.perkhidmatan + ')' : '')]]],
    [[['Rujukan (Dokumen Kontrak/Work Request/TRPI/POG/SOP) : ', t.kontrak || '']]],
    [[['Klinik : ', a.fasiliti]]],
    [[['Kontraktor : ', t.syarikat || '']]],
    [[['Kawasan/Unit : ', f.lokasi || '-']]],
    [[['Gambar : ', _tanda_(gb.length > 0) + ' Ya     ' + _tanda_(!gb.length) + ' Tidak']]],
    [[['Butiran Ketidakpatuhan (Non Conformance Report, NCR):\n', butiran]]]
  ], { w: [W] });
  if (gb.length) {
    var sel = tb.getRow(7).getCell(0), pg = sel.appendParagraph('');
    pg.setAlignment(AL.CENTER).setSpacingAfter(4);
    gb.slice(0, 2).forEach(function (fid, k) {
      try {
        if (k) pg.appendText('  ');
        var im = pg.appendInlineImage(DriveApp.getFileById(fid).getBlob()), w = im.getWidth(), h = im.getHeight();
        var z = Math.min((gb.length > 1 ? 235 : 330) / w, 150 / h, 1);
        im.setWidth(Math.round(w * z)).setHeight(Math.round(h * z));
      } catch (e) {}
    });
  }

  _p_(b, 'Disediakan Oleh (JKN/PKD/YM/LO):', { b: true, sz: 9.5, after: 2 });
  var tOleh = _jadual_(b, [['Tandatangan', 'Nama', 'Cop & Jawatan', 'Tarikh & Masa'],
    ['', oleh.nama || f.auditor || '', oleh.jawatan || '', tarikhMasa]], { hdr: 1, w: [110, 150, 140, 115] });
  [[0, oleh.ttdId, 98, 45], [2, oleh.copId, 128, 55]].forEach(function (x) {
    if (!x[1]) return;
    try {
      var sel = tOleh.getRow(1).getCell(x[0]), pg = x[0] === 0 ? sel.getChild(0).asParagraph() : sel.insertParagraph(0, '');
      pg.setAlignment(AL.CENTER).setSpacingAfter(2);
      var im = pg.appendInlineImage(_blobTtd_(x[1])), z = Math.min(x[2] / im.getWidth(), x[3] / im.getHeight(), 1);
      im.setWidth(Math.round(im.getWidth() * z)).setHeight(Math.round(im.getHeight() * z));
    } catch (e) {}
  });

  _p_(b, 'Rekod Serahan Salinan:', { b: true, sz: 9.5, after: 2 });
  _jadual_(b, [['Penerima', 'Faks', 'Emel', 'Tangan'],
    ['Kontraktor', '☐', '☐', '☐'], ['Pegawai Liaison (Klinik)', '☐', '☐', '☐'], ['Pejabat Kesihatan Daerah', '☐', '☐', '☐'], ['Jabatan Kesihatan Negeri', '☐', '☐', '☐']],
    { hdr: 1, w: [235, 93, 93, 94], tengah: [1, 2, 3] });

  _p_(b, 'Pengesahan Penerimaan Oleh Kontraktor:', { b: true, sz: 9.5, after: 2 });
  _jadual_(b, [['Tandatangan', 'Nama', 'Cop & Jawatan', 'Tarikh & Masa'], ['\n\n', '', '', '']], { hdr: 1, w: [110, 150, 140, 115] });

  _p_(b, 'Nota: *tanda / yang berkenaan. Borang ini digunakan oleh JKN/PKD/YM/LO. Kontraktor hendaklah mengambil tindakan pembetulan dalam tempoh yang ditetapkan; kegagalan berbuat demikian boleh menyebabkan potongan bayaran mengikut peruntukan kontrak.', { sz: 8, after: 6 });

  _jadual_(b, [[[['Tempoh : ', X.tempoh + ' hari (Tempoh dari tarikh diperiksa)']], [['Tarikh NCR ditutup : ', _fdp_(X.sasaran) + ' (Tarikh yang dipersetujui)']]]], { w: [257, 258] });

  _p_(b, 'Tindakan Pembetulan oleh Kontraktor:', { b: true, sz: 9.5, after: 2 });
  _jadual_(b, [['\n\n\n\n']], { w: [W] });
  _p_(b, 'Disediakan Oleh Kontraktor:', { b: true, sz: 9.5, after: 2 });
  _jadual_(b, [['Tandatangan', 'Nama', 'Jawatan', 'Tarikh'], ['\n\n', '', '', '']], { hdr: 1, w: [128, 129, 129, 129] });

  _p_(b, 'Ulasan Tindakan Pembetulan oleh Klinik/PKD/JKN:', { b: true, sz: 9.5, after: 2 });
  _jadual_(b, [['\n\n\n']], { w: [W] });
  _p_(b, 'Disahkan Oleh Klinik/PKD/JKN:', { b: true, sz: 9.5, after: 2 });
  _jadual_(b, [['Tandatangan', 'Nama', 'Jawatan', 'Tarikh'], ['\n\n', '', '', '']], { hdr: 1, w: [128, 129, 129, 129] });

  _jadual_(b, [['Status NCR (jika tidak ditutup dalam tempoh)', 'Ya / Tidak', 'Tarikh NCR ditutup (dipersetujui)', 'Tarikh Tutup NCR Sebenar', 'Penalti (RM)', 'T/tgn dan Cop Pengeluar NCR', 'T/tgn Terima dan Cop oleh Kontraktor'],
    ['NCR Pertama ditutup', '', _fdp_(X.sasaran), '', '', '', ''], ['NCR Kedua ditutup', '', '', '', '', '', ''], ['NCR Ketiga ditutup', '', '', '', '', '', '']],
    { hdr: 1, w: [95, 50, 75, 70, 55, 85, 85], tengah: [1, 2, 3, 4] });
  return noLap;
}
// Jana Borang PSK 9.1 bagi setiap NCR dalam audit (satu dokumen, satu borang setiap halaman).
function janaBorangNcr(token, auditId) {
  try {
    var u = _session_(token);
    var row = _cariBaris_(TAB.audit, auditId); if (!row) return { ok: false, message: 'Audit tidak dijumpai.' };
    var a = _auditObj_(_rows_(TAB.audit).filter(function (r) { return r._row === row; })[0]);
    var t = _jenis_(a.jenis);
    if (!/PSK/i.test(t.kod)) return { ok: false, message: 'Borang PSK 9.1 hanya untuk audit PSK.' };
    var F = _penemuanAudit_(auditId), M = _model_(a, F, t);
    var ncr = M.all.filter(function (f) { return _isNcr_(f.kategori); });
    if (!ncr.length) return { ok: false, message: 'Tiada penemuan NCR dalam audit ini.' };
    var X = _konteksSlaid_(a, t, M, _gambarAudit_(auditId), 'ncr'), cache = {}, tet = _tetapan_(), blobs = {};
    _blobTtd_ = function (id) { return blobs[id] || (blobs[id] = DriveApp.getFileById(id).getBlob()); };
    var doc = _docBaru_(a, row, 22, 'Borang PSK 9.1 NCR ' + a.fasiliti);
    var b = doc.getBody(); _gaya_(b); b.setMarginTop(30).setMarginBottom(30).setMarginLeft(40).setMarginRight(40);
    ncr.forEach(function (f, i) {
      var em = f.emel || u.emel;
      if (!cache[em]) { cache[em] = _findUser_(em) || { nama: f.auditor }; cache[em].ttdId = tet['tandatanganId:' + em] || ''; cache[em].copId = tet['copId:' + em] || ''; }
      if (i > 0) b.appendPageBreak();
      _ncrHalaman_(b, X, f, i + 1, cache[em]);
    });
    var p0 = b.getChild(0); if (p0.getType() === DocumentApp.ElementType.PARAGRAPH && !p0.asParagraph().getText() && b.getNumChildren() > 1) p0.removeFromParent();
    doc.saveAndClose();
    _log_(u.emel, auditId, 'Jana Borang PSK 9.1', ncr.length + ' NCR');
    return { ok: true, id: doc.getId(), url: doc.getUrl(), jumlah: ncr.length };
  } catch (e) { return { ok: false, message: String(e.message || e) }; }
}
