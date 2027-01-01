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
// Borang PSK 9.1 (Versi 3.0, POG Appendix 3). Susun atur sama dengan borang NCR dalam Dashboard PSK:
// satu grid 12 lajur, kotak Kod Servis bersebelahan Rujukan, Rekod Serahan Salinan di sebelah tandatangan,
// nota rasmi penuh dan jadual Status NCR. Dibina sebagai HTML lalu ditukar kepada Google Docs (untuk PDF dan Word).
function _hx_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '<br>'); }
// Drive tidak dapat mengimport HTML dengan gambar data: yang besar, jadi gambar ditanda dengan token
// {{IMG|id|tinggi}} dan dimasukkan selepas import melalui DocumentApp.
function _uriImej_(fid, tinggi) { return fid ? '{{IMG|' + fid + '|' + (tinggi || 60) + '}}' : ''; }
function _masukImej_(doc) {
  var b = doc.getBody(), cari, n = 0, blobs = {}, re = /\{\{IMG\|([^|}]+)\|(\d+)\}\}/g;
  while ((cari = b.findText('\\{\\{IMG\\|'))) {
    var par = cari.getElement().getParent(), teks = par.asParagraph ? par.asParagraph().getText() : par.getText(), m, L = [];
    while ((m = re.exec(teks))) L.push([m[1], +m[2]]);
    var baki = teks.replace(re, '').trim();
    par.asParagraph().clear();
    if (baki) par.asParagraph().appendText(baki + ' ');
    L.forEach(function (x, i) {
      try {
        var blob = blobs[x[0]] || (blobs[x[0]] = x[0] === 'JATA' ? Utilities.newBlob(Utilities.base64Decode(JATA_.split(',')[1]), 'image/jpeg', 'jata.jpg') : DriveApp.getFileById(x[0]).getBlob());
        if (i) par.asParagraph().appendText('  ');
        var im = par.asParagraph().appendInlineImage(blob), h = x[1] * 1.33, z = h / im.getHeight();
        im.setHeight(Math.round(h)).setWidth(Math.round(im.getWidth() * z)); n++;
      } catch (e) {}
    });
  }
  return n;
}
function _ncrHtml_(X, f, bil, oleh) {
  var a = X.a, t = X.t;
  var thn = (_pd_(a.tarikhMula) || new Date()).getFullYear();
  var noLap = 'NCR/' + _singkatan_(a.fasiliti) + '/' + thn + '/' + ('00' + bil).slice(-3);
  var sv = String(f.perkhidmatan || '').toUpperCase(), kod = /FEMS/.test(sv) ? 'FEMS' : /CLS/.test(sv) ? 'CLS' : 'LAIN-LAIN';
  var masa = f.createdAt ? Utilities.formatDate(new Date(f.createdAt), 'Asia/Kuala_Lumpur', 'h:mm a') : '';
  var gb = X.gb[f.id] || [], sb = gb.filter(String);
  var td = function (span, isi, gaya, baris) { return '<td colspan="' + span + '"' + (baris ? ' rowspan="' + baris + '"' : '') + (gaya ? ' style="' + gaya + '"' : '') + '>' + isi + '</td>'; };
  var tr = function (x) { return '<tr>' + x + '</tr>'; }, T = 'text-align:center;', M = T + 'vertical-align:middle;';
  var YT = function (v) { return v === 'Ya' ? '<b>Ya</b> / <s>Tidak</s>' : v === 'Tidak' ? '<s>Ya</s> / <b>Tidak</b>' : 'Ya / Tidak'; };
  var d = function (rows) { return '<table class="d">' + rows.map(function (r) { return '<tr><td width="30%">' + r[0] + '</td><td width="4%">:</td><td>' + (r[1] || '&nbsp;') + '</td></tr>'; }).join('') + '</table>'; };
  var kosong = function (jaw, tm) { return d([['Tandatangan', '<br><br>'], ['Nama', ''], [jaw, ''], [tm, '']]); };
  var gbr = function (L, tinggi) { return '<table class="g"><tr>' + L.map(function (u) { return '<td width="' + Math.floor(100 / L.length) + '%" style="' + T + 'border:0">' + _uriImej_(u, tinggi) + '</td>'; }).join('') + '</tr></table>'; };
  var imTtd = _uriImej_(oleh.ttdId, 34) + (oleh.copId ? ' ' + _uriImej_(oleh.copId, 34) : '');

  var h = '<table class="k">';
  h += tr([15, 7.3, 7.1, 12.6, 10.7, 3.6, 6.6, 4.7, 5.4, 7.7, 8, 11.3].map(function (w) { return '<td width="' + w + '%" style="border:0;padding:0;height:1px;font-size:1pt"></td>'; }).join(''));
  h += tr(td(2, _uriImej_('JATA', 55), M, 2) + td(6, '<b>SEKTOR OPERASI KLINIK<br>BAHAGIAN PERKHIDMATAN KEJURUTERAAN<br>KEMENTERIAN KESIHATAN MALAYSIA</b>', M) + td(4, 'Versi : 3.0<br>No. Dokumen - PSK/9.1<br>Tarikh Kuatkuasa : September 2022', 'font-size:8pt;vertical-align:middle'));
  h += tr(td(6, '<b>NON CONFORMANCE REPORT</b>', M) + td(4, '<b>REPORT NO: ' + _hx_(noLap) + '</b>', 'vertical-align:middle'));
  var lbl = function (l, v) { return td(1, l, 'border-right:0') + td(3, ': ' + v, 'border-left:0'); };
  h += tr(lbl('Projek', '<b>PERKHIDMATAN SOKONGAN KLINIK (PSK) KEMENTERIAN KESIHATAN MALAYSIA DI NEGERI PULAU PINANG</b>') + td(2, '<b>Kod Servis<br>(Sila tandakan \' / \')</b>', M) + td(6, '<b>Rujukan (Dokumen Kontrak)</b>', M));
  [['Klinik', a.fasiliti, 'FEMS'], ['Kontraktor', t.syarikat || '', 'CLS'], ['Kawasan/Unit', f.lokasi || '-', 'LAIN-LAIN']].forEach(function (r) {
    var ya = kod === r[2];
    h += tr(lbl(r[0], _hx_(r[1])) + td(1, r[2]) + td(1, ya ? '<b>/</b>' : '&nbsp;', T) + td(6, ya ? _hx_(t.kontrak || '') + (r[2] === 'LAIN-LAIN' && f.perkhidmatan ? ' (' + _hx_(f.perkhidmatan) + ')' : '') : '&nbsp;'));
  });
  h += tr(lbl('Gambar', YT(sb.length ? 'Ya' : 'Tidak')) + td(1, '&nbsp;') + td(1, '&nbsp;') + td(6, '&nbsp;'));
  h += tr(td(12, '<b>Butiran Ketidakpatuhan (Non-Conformance Report, NCR):</b>'));
  h += tr(td(12, _hx_(f.penemuan) + (sb.length ? gbr(sb.slice(0, 2), 125) + (sb.length > 2 ? '<i>Gambar lain dalam lampiran.</i>' : '') : '<br><br><br><br><br>')));
  h += tr(td(4, '<b><s>Diperiksa</s> Disediakan Oleh (JKN/PKD/YM/LO)</b>' + d([['Tandatangan', imTtd || '<br><br>'], ['Nama', _hx_(oleh.nama || f.auditor || '')], ['Cop &amp; Jawatan', _hx_(oleh.jawatan || '')], ['Tarikh &amp; Masa', _fdp_(a.tarikhMula) + (masa ? ', ' + masa : '')]]), '', 6) + td(5, '<b>Rekod Serahan Salinan</b>', M, 2) + td(3, '<b>Serahan secara*:</b>', T));
  h += tr(['Faks', 'Emel', 'Tangan'].map(function (x) { return td(1, x, T); }).join(''));
  ['Kontraktor', 'Pegawai Liason (klinik)', 'Pejabat Kesihatan Daerah', 'Jabatan Kesihatan Negeri'].forEach(function (x) { h += tr(td(5, x) + td(1, '&nbsp;') + td(1, '&nbsp;') + td(1, '&nbsp;')); });
  h += tr(td(4, '<b>Pengesahan Penerimaan Oleh Kontraktor:</b>' + kosong('Cop &amp; Jawatan', 'Tarikh &amp; Masa')) + td(8, '<b>Nota:</b><br>*tanda / yang berkenaan<br>-Borang ini digunakan oleh JKN/PKD/YM/LO<br>-Pihak kontraktor perlu melaksanakan tindakan pembetulan mengikut tempoh yang telah dipersetujui setelah NCR dikeluarkan. Tindakan Pembetulan hendaklah disahkan oleh JKN/PKD/YM/LO dan borang NCR yang telah ditutup hendaklah disimpan di klinik terlibat sebagai rujukan dan salinan ke JKN/PKD. Jika terdapat NCR yang tidak ditutup atau melebihi tempoh yang ditetapkan, pemotongan fi akan dikenakan mengikut di dalam perjanjian kontrak.', 'font-size:7.5pt'));
  h += tr(td(6, '<b>Tempoh : ' + X.tempoh + ' hari</b><br><i>(Tempoh dari tarikh diperiksa)</i>', 'border-right:0') + td(6, '<b>Tarikh NCR ditutup : ' + _fdp_(X.sasaran) + '</b><br><i>(Tarikh yang dipersetujui)</i>', 'border-left:0'));
  h += tr(td(6, '<b>Tindakan Pembetulan oleh Kontraktor:</b><br><br><br><br>') + td(6, '<b>Disediakan Oleh Kontraktor</b>' + kosong('Jawatan', 'Tarikh')));
  h += tr(td(6, '<b>Ulasan Tindakan Pembetulan oleh Klinik/PKD/JKN:</b><br><br><br><br>') + td(6, '<b>Disahkan Oleh Klinik/PKD/JKN</b>' + kosong('Jawatan', 'Tarikh')));
  h += tr(td(3, '<b>Status NCR</b><br><i>(jika tidak ditutup dalam tempoh yang ditetapkan)</i>') + td(1, 'Tarikh NCR ditutup : (Tarikh yang dipersetujui)', M) + td(1, 'Tarikh Tutup NCR Sebenar', M) + td(2, 'Penalti<br>(RM)', M) + td(3, 'T/tgn dan Cop Pengeluar NCR', M) + td(2, 'T/tgn Terima dan Cop oleh Kontraktor', M));
  ['Pertama', 'Kedua', 'Ketiga'].forEach(function (x, i) { h += tr(td(3, 'NCR ' + x + ' ditutup : Ya / Tidak') + td(1, i ? '&nbsp;' : _fdp_(X.sasaran), M) + td(1, '&nbsp;') + td(2, '&nbsp;') + td(3, '&nbsp;') + td(2, '&nbsp;')); });
  h += '</table>';
  if (sb.length > 2) h += '<p class="b"><b>Lampiran gambar NCR, ' + _hx_(noLap) + '</b></p>' + '<p><b>Gambar semasa pemeriksaan</b></p>' + sb.slice(2).reduce(function (o, u, i, L) { return i % 2 ? o : o + gbr(L.slice(i, i + 2), 220); }, '');
  return h;
}
// Tukar HTML kepada Google Docs melalui Drive API (import), dalam folder audit. Dokumen lama dibuang ke tong sampah.
function _docDariHtml_(a, row, col, nama, html) {
  var sh = _tab_(TAB.audit), lama = String(sh.getRange(row, col).getValue() || ''), sempadan = 'semak' + Date.now();
  var meta = { name: nama, mimeType: 'application/vnd.google-apps.document', parents: [_folderAudit_(a.id, row).getId()] };
  var badan = '--' + sempadan + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + sempadan + '\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n' + html + '\r\n--' + sempadan + '--';
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'post', contentType: 'multipart/related; boundary=' + sempadan, payload: Utilities.newBlob(badan).getBytes(), headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Gagal menukar borang kepada Google Docs: ' + r.getContentText().slice(0, 200));
  var id = JSON.parse(r.getContentText()).id;
  sh.getRange(row, col).setValue(id);
  if (lama && lama !== id) { try { DriveApp.getFileById(lama).setTrashed(true); } catch (e) {} }
  // A4 dan margin kecil supaya satu NCR muat satu halaman.
  var doc = DocumentApp.openById(id), b = doc.getBody();
  b.setPageWidth(595.3).setPageHeight(841.9).setMarginTop(26).setMarginBottom(26).setMarginLeft(28).setMarginRight(28);
  _masukImej_(doc);
  doc.saveAndClose();
  return id;
}
// HTML lengkap semua NCR (satu borang setiap halaman). Tandatangan/cop ikut pegawai yang merekod setiap NCR.
function _htmlBorangNcr_(X, ncr, emelLalai) {
  var pengguna = {}, tet = _tetapan_();
  var css = '<style>body{font-family:"Times New Roman",serif;font-size:8.5pt;color:#000}table.k{width:100%;border-collapse:collapse}table.k td{border:1px solid #000;padding:2px 4px;vertical-align:top;font-size:8.5pt}table.d,table.g{width:100%;border-collapse:collapse}table.d td,table.g td{border:0;padding:1px 2px;font-size:8.5pt}.b{page-break-before:always}</style>';
  var isi = ncr.map(function (f, i) {
    var em = f.emel || emelLalai;
    if (!pengguna[em]) { pengguna[em] = _findUser_(em) || { nama: f.auditor }; pengguna[em].ttdId = tet['tandatanganId:' + em] || ''; pengguna[em].copId = tet['copId:' + em] || ''; }
    return (i ? '<p class="b" style="page-break-before:always"></p>' : '') + _ncrHtml_(X, f, i + 1, pengguna[em]);
  }).join('');
  return '<!DOCTYPE html><html><head><meta charset="utf-8">' + css + '</head><body>' + isi + '</body></html>';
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
    var X = _konteksSlaid_(a, t, M, _gambarAudit_(auditId), 'ncr');
    var html = _htmlBorangNcr_(X, ncr, u.emel);
    var id = _docDariHtml_(a, row, 22, 'Borang PSK 9.1 NCR ' + a.fasiliti, html);
    _log_(u.emel, auditId, 'Jana Borang PSK 9.1', ncr.length + ' NCR');
    return { ok: true, id: id, url: 'https://docs.google.com/document/d/' + id + '/edit', jumlah: ncr.length };
  } catch (e) { return { ok: false, message: String(e.message || e) }; }
}

var JATA_ = 'data:image/jpeg;base64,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';

