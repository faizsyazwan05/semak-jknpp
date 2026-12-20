/**
 * SEMAK - Pustaka penemuan lalai.
 * Dimasukkan ke tab Pustaka_Penemuan semasa setup() kali pertama.
 * Sumber: Laporan Audit Teknikal PSH Hospital Balik Pulau (Dis 2026) dan contoh audit PSK.
 * Pustaka akan terus bertambah secara automatik setiap kali penemuan lengkap disimpan.
 */
var _PL_PSH = [
  // [servis, kategori, indeks tema, penemuan, implikasi, cadangan]
  ['FEMS', 'NCR', 4, 'Paparan skrin Digital Power Meter (DPM) pada Main Switchboard (MSB) dan Sub-Switchboard (SSB) tidak jelas dan sukar dibaca.', 'Parameter elektrik (voltan, arus dan kuasa) tidak dapat dipantau dengan tepat.', 'Menggantikan DPM yang rosak dan mengesahkan bacaan selepas pemasangan.'],
  ['FEMS', 'NCR', 4, 'Penyelenggaraan Pencegahan Terancang (PPM) tertunggak bagi beberapa aset; pelekat PPM telah tamat tempoh dan tiada pelekat PPM pada sebahagian aset.', 'Status penyelenggaraan aset tidak dapat dipastikan dan risiko kerosakan semasa digunakan meningkat.', 'Melaksanakan PPM yang tertunggak dengan segera, menampal pelekat PPM terkini pada setiap aset, mengemas kini rekod dalam sistem, dan memastikan PPM seterusnya dilaksanakan sebelum tarikh luput.'],
  ['FEMS', 'Teguran', 2, 'Alat pemadam api didapati tidak berkunci (tiada pin keselamatan).', 'Alat pemadam api berisiko dilepaskan secara tidak sengaja atau diusik, dan mungkin tidak berfungsi ketika kecemasan.', 'Memasang semula pin keselamatan dan tag pemeriksaan, serta memeriksa semua alat pemadam api di kawasan tersebut.'],
  ['FEMS', 'Teguran', 2, 'Barang (tangga) disimpan di dalam bilik suis elektrik.', 'Menghalang akses ke panel elektrik dan menimbulkan risiko keselamatan.', 'Mengeluarkan barang tersebut dan menyimpannya di stor yang sesuai; bilik suis hendaklah bebas daripada barang yang tidak berkaitan.'],
  ['FEMS', 'Teguran', 6, 'Dahan pokok menjalar sehingga ke bumbung bangunan.', 'Boleh merosakkan bumbung, menyumbat saluran air hujan dan menjadi laluan haiwan perosak.', 'Mencantas dahan pokok dan melaksanakan pemantauan berkala.'],
  ['FEMS', 'Teguran', 0, 'Terdapat lubang pada paip air hujan (downpipe) yang boleh menyebabkan haiwan perosak masuk ke dalam siling.', 'Risiko serangan haiwan perosak dan kerosakan siling.', 'Menutup lubang tersebut dan memasang penutup atau jaring yang sesuai.'],
  ['FEMS', 'Teguran', 0, 'Lapisan kalis air tidak memuaskan dan terdapat keretakan pada dinding.', 'Risiko resapan air yang boleh merosakkan struktur dan peralatan berdekatan.', 'Menjalankan pemeriksaan terperinci, membaiki keretakan dan melaksanakan semula lapisan kalis air.'],
  ['FEMS', 'Teguran', 0, 'Cat pada paip mekanikal telah tertanggal.', 'Paip terdedah kepada karat dan pengenalan kod warna paip terjejas.', 'Membersihkan permukaan paip dan mengecat semula mengikut kod warna paip yang ditetapkan.'],
  ['FEMS', 'Teguran', 1, 'Terdapat sawang pada siling bilik motor lif.', 'Habuk dan sawang boleh menjejaskan peralatan lif.', 'Membersihkan sawang dan memasukkan bilik motor lif ke dalam jadual pembersihan berkala.'],
  ['FEMS', 'NCR', 4, 'PPM tertunggak bagi Fan Coil Unit (FCU)/panel AHU dan unit kawalan suhu; pelekat PPM telah tamat tempoh.', 'Kawalan suhu berisiko gagal dan menjejaskan operasi.', 'Melaksanakan PPM tertunggak dengan segera, menampal pelekat PPM terkini dan memastikan PPM seterusnya dilaksanakan sebelum tarikh luput.'],
  ['FEMS', 'NCR', 0, 'Railing ramp telah berkarat dan railing keluli tahan karat (stainless steel) didapati rosak serta tidak selamat digunakan.', 'Risiko kecederaan kepada pesakit, pelawat dan kakitangan.', 'Membaiki atau menggantikan railing yang rosak dengan segera, serta membersihkan karat dan mengecat semula railing ramp.'],
  ['FEMS', 'NCR', 0, 'Saluran paip sanitari yang tidak lagi digunakan masih dibiarkan di tapak.', 'Boleh menjadi laluan bau, serangga dan haiwan perosak.', 'Menanggalkan paip tersebut atau menutupnya secara kekal.'],
  ['FEMS', 'NCR', 0, 'Paip luar didapati berkarat dan bocor.', 'Pembaziran air dan risiko kerosakan yang lebih teruk.', 'Menggantikan bahagian paip yang rosak dan menjalankan ujian kebocoran.'],
  ['FEMS', 'NCR', 0, 'Paip bekalan air tidak diikat dengan kemas dan terletak di dalam longkang.', 'Paip mudah teranjak atau rosak dan berisiko tercemar.', 'Memasang semula paip menggunakan pengapit atau klip paip yang betul dan mengalihkannya keluar dari longkang.'],
  ['FEMS', 'NCR', 2, 'Earth chamber sistem perlindungan kilat tidak kelihatan kerana ditutupi rumput.', 'Pemeriksaan dan pengujian sistem pembumian tidak dapat dilaksanakan.', 'Membersihkan rumput dan memastikan earth chamber sentiasa kelihatan serta mudah diakses.'],
  ['FEMS', 'NCR', 2, 'Pemasangan elektrik tidak sempurna dan terdedah, termasuk lengkapan lampu dinding luar yang tidak bertutup.', 'Risiko kejutan elektrik dan kerosakan akibat air hujan.', 'Memasang penutup atau menggantikan lengkapan lampu dan aksesori elektrik yang terdedah.'],
  ['FEMS', 'NCR', 2, 'Terdapat fault pada alarm panel.', 'Amaran kecemasan berisiko tidak berfungsi apabila diperlukan.', 'Mengenal pasti punca fault, membaiki dan menguji semula panel, serta merekodkan kerja pembaikan.'],
  ['FEMS', 'NCR', 2, 'Silinder gas didapati kosong dan tidak diikat dengan rantai keselamatan.', 'Bekalan gas terganggu dan silinder berisiko tumbang.', 'Menggantikan silinder yang kosong dengan segera dan mengikat semua silinder dengan rantai keselamatan.'],
  ['FEMS', 'Teguran', 2, 'Panel elektrik tidak berkunci.', 'Panel boleh diakses oleh pihak yang tidak berkenaan.', 'Memasang kunci pada panel dan memastikan panel sentiasa berkunci.'],
  ['FEMS', 'NCR', 0, 'Jeriji tingkap berkarat.', 'Kekuatan jeriji berkurang serta menjejaskan keselamatan dan estetika.', 'Membersihkan karat dan mengecat semula jeriji, atau menggantikan jeriji yang teruk berkarat.'],
  ['FEMS', 'Teguran', 0, 'Klip pengikat paip/konduit longgar dan terdapat celah pada pertemuan siling dan laluan paip.', 'Paip/konduit mudah teranjak dan celah boleh menjadi laluan haiwan perosak.', 'Memasang semula atau menggantikan klip pengikat supaya kukuh dan menutup celah pada siling.'],
  ['FEMS', 'NCR', 0, 'Air menitik dari paip sinki.', 'Pembaziran air dan lantai menjadi licin.', 'Membaiki atau menggantikan kepala paip atau injap sinki.'],
  ['FEMS', 'NCR', 0, 'Penyangkut (hook) di tandas patah dan hos paip diletakkan di dalam tong air bersih.', 'Risiko pencemaran air bersih.', 'Menggantikan hook yang patah dan menyediakan penyangkut hos yang sesuai.'],
  ['FEMS', 'NCR', 2, 'Silinder gas penyaman udara (refrigerant) disimpan di tempat terbuka.', 'Risiko keselamatan dan kebocoran gas.', 'Menyimpan silinder di stor khas yang berkunci dan berpengudaraan baik, dalam keadaan tegak dan diikat.'],
  ['FEMS', 'NCR', 1, 'Stor penyimpanan tidak teratur dan bersepah; peralatan serta barangan disimpan secara bertindih tanpa susunan yang sistematik.', 'Risiko kemalangan dan pengurusan barang menjadi sukar.', 'Melaksanakan kerja pengemasan dan penyusunan semula supaya ruang penyimpanan sentiasa kemas, bersih dan selamat.'],
  ['FEMS', 'NCR', 4, 'Tarikh sah kalibrasi alat penimbang (weighing scale) telah tamat.', 'Ketepatan bacaan berat tidak dapat disahkan.', 'Melaksanakan kalibrasi semula oleh pihak bertauliah dan menampal pelekat serta sijil kalibrasi terkini.'],
  ['FEMS', 'NCR', 0, 'Cat pada pagar dan tembok pagar menggelupas, serta terdapat pagar yang berlubang.', 'Menjejaskan keselamatan perimeter dan imej fasiliti.', 'Membaiki bahagian pagar yang berlubang dan mengecat semula pagar serta tembok.'],
  ['FEMS', 'NCR', 0, 'EPDM rubber mat di kawasan luar rosak.', 'Risiko pengguna tersadung dan tercedera.', 'Membaiki atau menggantikan EPDM rubber mat, atau mengeluarkan Technical Advice (TA).'],
  ['FEMS', 'NCR', 0, 'Terdapat keretakan pada struktur loji rawatan kumbahan (STP).', 'Risiko kebocoran efluen dan pencemaran.', 'Membaiki keretakan atau mengeluarkan Technical Advice (TA).'],
  ['FEMS', 'NCR', 6, 'Pokok tumbuh dan menjalar di sekitar struktur STP.', 'Akar dan tumbuhan boleh merosakkan struktur STP serta menghalang akses penyelenggaraan.', 'Membersihkan tumbuhan dan melaksanakan penyelenggaraan kawasan secara berkala.'],
  ['BEMS', 'NCR', 4, 'Tiada pelekat PPM pada peralatan BEMS.', 'Status PPM peralatan tidak dapat disahkan oleh pengguna.', 'Menyemak status PPM dalam sistem, melaksanakan PPM yang tertunggak dan menampal pelekat PPM terkini.'],
  ['CLS', 'NCR', 5, 'Senarai semak (checklist) pembersihan tandas tidak dikemas kini.', 'Kekerapan pembersihan tandas tidak dapat disahkan.', 'Mengemas kini senarai semak mengikut jadual yang ditetapkan dalam kontrak.'],
  ['CLS', 'Teguran', 1, 'Terdapat lipas pada peralatan/aksesori di dalam bilik.', 'Risiko jangkitan dan kerosakan peralatan.', 'Melaksanakan kawalan makhluk perosak dan pemeriksaan berkala bagi mengelakkan kejadian berulang.'],
  ['CLS', 'NCR', 1, 'Longkang berkulat dan terdapat sisa paip penyaman udara yang dibiarkan di dalam longkang.', 'Aliran air tersekat dan menjadi tempat pembiakan nyamuk serta kulat.', 'Membuang sisa paip, membersihkan longkang dan mengenal pasti punca kelembapan.'],
  ['CLS', 'NCR', 1, 'Konduit PVC elektrik yang tidak digunakan dibiarkan terbiar.', 'Menjejaskan kebersihan dan kekemasan kawasan.', 'Mengalihkan dan melupuskan konduit terbiar ke tempat yang sesuai.'],
  ['CLS', 'NCR', 3, 'Tong sampah penuh melebihi kapasiti sehingga penutup tidak dapat ditutup dengan sempurna.', 'Bau, serangga dan risiko jangkitan.', 'Meningkatkan kekerapan pengutipan sampah dan memastikan tong dikosongkan sebelum penuh.'],
  ['CLS', 'NCR', 1, 'Kipas dan peralatan berhabuk.', 'Habuk boleh menjejaskan kualiti udara dan kawalan jangkitan.', 'Melaksanakan pembersihan dengan kaedah yang betul dan mengikut jadual.'],
  ['CLS', 'NCR', 1, 'Terdapat kotoran dan sampah di ruang antara almari.', 'Menjejaskan kebersihan dan kawalan jangkitan.', 'Melaksanakan pembersihan berkala di kawasan tersebut.'],
  ['CLS', 'NCR', 1, 'Tandas tidak bersih: terdapat kotoran pada celah lantai, tempat letak sabun berlumut, dan floor trap dipenuhi rambut serta sampah.', 'Risiko jangkitan, bau dan saluran tersumbat.', 'Melaksanakan pembersihan menyeluruh (deep cleaning) dan memantau pembersihan tandas mengikut jadual.'],
  ['CLS', 'NCR', 6, 'Longkang di kawasan luar berlumut.', 'Permukaan licin dan aliran air terganggu.', 'Membersihkan lumut dan melaksanakan pembersihan longkang secara berkala.'],
  ['CLS', 'NCR', 1, 'Sisa binaan dan sisa di dalam kontena tidak diuruskan dan tidak dibersihkan.', 'Menjejaskan kebersihan dan boleh menjadi tempat pembiakan haiwan perosak.', 'Membersihkan dan melupuskan sisa ke tempat yang ditetapkan.'],
  ['LLS', 'NCR', 3, 'Linen yang diterima daripada loji dobi diletakkan di atas lantai/tikar getah tanpa jarak antara linen dan lantai.', 'Risiko pencemaran linen bersih.', 'Memastikan terdapat jarak antara linen dan lantai (contohnya menggunakan rak atau pallet) semasa pengasingan linen.'],
  ['LLS', 'Teguran', 3, 'Tiada label jenis linen pada rak penyimpanan.', 'Proses pengenalpastian dan pengasingan linen menjadi sukar.', 'Melabel rak penyimpanan mengikut jenis linen.'],
  ['LLS', 'Teguran', 3, 'Linen dijumpai diletakkan di atas tong air.', 'Risiko pencemaran linen.', 'Memastikan linen diletakkan di tempat penyimpanan yang ditetapkan.'],
  ['HWMS', 'Teguran', 3, 'Kakitangan tidak memakai sarung tangan semasa mengendalikan beg sisa, dan tidak ditegur oleh petugas stor.', 'Risiko pendedahan kepada bahan berjangkit.', 'Mewajibkan pemakaian sarung tangan semasa mengendalikan sisa, memperketat pemantauan dan teguran oleh petugas stor, serta memberi peringatan SOP/PPE secara berkala.'],
  ['HWMS', 'Teguran', 3, 'Kemudahan pancuran kecemasan (emergency shower) terletak terlalu jauh dari stor sisa.', 'Bantuan segera tidak dapat diberikan sekiranya berlaku tumpahan atau percikan bahan berbahaya.', 'Menyediakan pancuran kecemasan dan eyewash berhampiran stor supaya boleh dicapai dalam masa 10 saat.'],
  ['HWMS', 'NCR', 3, 'Beg plastik sisa klinikal dibuang di tempat yang tidak sepatutnya.', 'Risiko pendedahan kepada sisa berjangkit.', 'Memastikan semua sisa klinikal dibuang ke dalam bekas yang ditetapkan.'],
  ['UMUM', 'Teguran', 7, 'Tiada dinding pembahagi bagi setiap kategori barang kitar semula (3R).', 'Barangan kitar semula sukar diasingkan.', 'Memasang dinding pembahagi supaya barangan dapat diasingkan mengikut jenis.']
];

// Contoh penemuan lazim audit PSK (klinik kesihatan). Kod deduction ikut amalan laporan PSK sedia ada.
var _PL_PSK = [
  // [servis, kategori, indeks tema, penemuan, implikasi, cadangan, deduction]
  ['FEMS', 'NCR', 4, 'PPM tertunggak bagi aset dan pelekat PPM telah tamat tempoh.', 'Status penyelenggaraan aset tidak dapat dipastikan dan risiko kerosakan meningkat.', 'Melaksanakan PPM tertunggak dengan segera, menampal pelekat PPM terkini dan mengemas kini rekod dalam sistem.', 'B.3 Scheduled Maintenance'],
  ['FEMS', 'NCR', 5, 'Rekod dan laporan FMS tidak lengkap atau tidak dikemas kini.', 'Prestasi perkhidmatan tidak dapat disahkan semasa pemantauan.', 'Melengkapkan dan mengemas kini rekod FMS mengikut keperluan POG.', 'FMS report dan record'],
  ['FEMS', 'NCR', 0, 'Siling bernoda/rosak akibat kebocoran air.', 'Risiko siling runtuh, pertumbuhan kulat dan kerosakan peralatan.', 'Mengenal pasti dan membaiki punca kebocoran, kemudian menggantikan papan siling yang rosak.', ''],
  ['FEMS', 'NCR', 0, 'Cat dinding menggelupas dan berkulat.', 'Menjejaskan kebersihan, estetika dan kawalan infeksi.', 'Merawat permukaan dan mengecat semula dinding.', ''],
  ['FEMS', 'NCR', 2, 'Lampu/lengkapan elektrik tidak berfungsi.', 'Pencahayaan tidak mencukupi dan menjejaskan keselamatan pengguna.', 'Membaiki atau menggantikan lengkapan elektrik yang rosak dan mengemas kini rekod CM.', ''],
  ['FEMS', 'NCR', 0, 'Pili/kepala paip bocor atau rosak di sinki.', 'Pembaziran air dan lantai menjadi licin.', 'Membaiki atau menggantikan pili yang rosak.', ''],
  ['FEMS', 'NCR', 4, 'Unit penyaman udara tidak berfungsi dengan baik / air menitik.', 'Keselesaan pengguna terjejas dan risiko kerosakan siling serta lantai licin.', 'Membaiki unit penyaman udara, membersihkan saluran air pemeluwapan dan memastikan PPM dilaksanakan.', 'B.3 Scheduled Maintenance'],
  ['FEMS', 'NCR', 6, 'Rumput panjang dan landskap tidak diselenggara.', 'Tempat pembiakan haiwan perosak dan menjejaskan imej klinik.', 'Memotong rumput dan menyelenggara landskap mengikut jadual Grounds Maintenance.', ''],
  ['FEMS', 'Teguran', 2, 'Alat pemadam api tidak diperiksa / tag pemeriksaan tidak dikemas kini.', 'Alat pemadam api mungkin tidak berfungsi ketika kecemasan.', 'Memeriksa dan mengemas kini tag pemeriksaan bagi semua alat pemadam api.', ''],
  ['CLS', 'NCR', 1, 'Lantai dan sudut bilik berhabuk dan kotor.', 'Menjejaskan kebersihan dan kawalan infeksi.', 'Melaksanakan pembersihan mengikut jadual dan memantau melalui senarai semak harian.', 'C2'],
  ['CLS', 'NCR', 1, 'Tandas kotor dan berbau.', 'Risiko jangkitan dan ketidakselesaan pengguna.', 'Melaksanakan pembersihan menyeluruh dan meningkatkan kekerapan pembersihan tandas.', 'C2'],
  ['CLS', 'NCR', 5, 'Senarai semak pembersihan tidak dikemas kini.', 'Kekerapan pembersihan tidak dapat disahkan.', 'Mengemas kini senarai semak mengikut jadual yang ditetapkan dalam kontrak.', 'C3'],
  ['CLS', 'NCR', 3, 'Stor sisa klinikal berpusat tidak bersih dan tidak berkunci.', 'Risiko pendedahan sisa berjangkit dan pencemaran.', 'Membersihkan stor sisa, memastikan stor sentiasa berkunci dan sisa disimpan mengikut garis panduan.', 'C3'],
  ['CSIP', 'NCR', 5, 'Dokumen CSIP tidak dikemas kini mengikut keadaan semasa klinik.', 'Pelaksanaan perkhidmatan tidak selari dengan keperluan klinik.', 'Mengemas kini CSIP dan mendapatkan pengesahan pihak klinik.', ''],
  ['CM', 'NCR', 5, 'Kerja Corrective Maintenance (CM) melebihi tempoh respons/pembaikan yang ditetapkan.', 'Gangguan perkhidmatan klinik berpanjangan.', 'Menyelesaikan kerja CM tertunggak dan memantau tempoh respons mengikut POG.', '']
];

function _pustakaLalai_() {
  return _PL_PSH.map(function (r) { return ['PSH', r[0], r[1], r[3], r[4], r[5], '', TEMA[r[2]], 'Laporan PSH Hospital Balik Pulau']; })
  .concat(_PL_PSK.map(function (r) { return ['PSK', r[0], r[1], r[3], r[4], r[5], r[6] || '', TEMA[r[2]], 'Contoh audit PSK']; }));
}
