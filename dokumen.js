// PDF (tanpa perpustakaan luar), sebut harga, invois, resit dan peringatan.
const lebarTeks = (s, saiz) => [...s].reduce((w, c) => w + (/[ .,:;!|il'\/]/.test(c) ? 278 : /[-()rtfj]/.test(c) ? 333 : /[MW]/.test(c) ? 889 : /[A-Z]/.test(c) ? 690 : 556), 0) * saiz / 1000;
const bersih = s => String(s ?? "").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7e\xa0-\xff]/g, "");
const escPdf = s => s.replace(/[\\()]/g, "\\$&");
const pecah = (s, n) => bersih(s).split("\n").flatMap(baris => {
  const hasil = [""];
  baris.split(" ").forEach(p => {
    while (p.length > n) { hasil.push(p.slice(0, n)); p = p.slice(n); }
    const i = hasil.length - 1;
    if ((hasil[i] + " " + p).trim().length > n) hasil.push(p); else hasil[i] = (hasil[i] + " " + p).trim();
  });
  return hasil.filter(Boolean);
});
function logoJpeg() {
  try {
    const img = document.querySelector(".brand img");
    const c = document.createElement("canvas"); c.width = c.height = 300;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 300, 300); x.drawImage(img, 0, 0, 300, 300);
    return atob(c.toDataURL("image/jpeg", 0.85).split(",")[1]);
  } catch { return null; }
}
// baris: { kiri, kanan, tebal, saiz } atau { garis: true } atau {} (ruang)
function binaPdf(baris) {
  const logo = logoJpeg(), halaman = [[]];
  let y = logo ? 712 : 800;
  if (logo) halaman[0].push("q 90 0 0 90 50 732 cm /L Do Q");
  const teks = (x, s, saiz, tebal) => halaman.at(-1).push(`BT /F${tebal ? 2 : 1} ${saiz} Tf ${x.toFixed(1)} ${y} Td (${escPdf(s)}) Tj ET`);
  baris.forEach(b => {
    const saiz = b.saiz || 11;
    if (y < 60) { halaman.push([]); y = 800; }
    if (b.garis) { halaman.at(-1).push(`0.8 G 50 ${y + 6} m 545 ${y + 6} l S 0 G`); y -= 10; return; }
    const kanan = bersih(b.kanan || "");
    const potong = pecah(b.kiri || "", Math.floor((kanan ? 360 : 495) / (saiz * 0.54)));
    if (kanan) teks(545 - lebarTeks(kanan, saiz), kanan, saiz, b.tebal);
    (potong.length ? potong : [""]).forEach((s, i) => {
      if (i) { y -= saiz + 5; if (y < 60) { halaman.push([]); y = 800; } }
      if (s) teks(50, s, saiz, b.tebal);
    });
    y -= saiz + 7;
  });
  const obj = ["<</Type/Catalog/Pages 2 0 R>>", "", "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>", "<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>"];
  let xo = "";
  if (logo) { obj.push(`<</Type/XObject/Subtype/Image/Width 300/Height 300/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${logo.length}>>stream\n${logo}\nendstream`); xo = `/XObject<</L ${obj.length} 0 R>>`; }
  const anak = halaman.map(h => {
    const isi = h.join("\n");
    obj.push(`<</Length ${isi.length}>>stream\n${isi}\nendstream`);
    obj.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>${xo}>>/Contents ${obj.length} 0 R>>`);
    return `${obj.length} 0 R`;
  });
  obj[1] = `<</Type/Pages/Kids[${anak.join(" ")}]/Count ${anak.length}>>`;
  let pdf = "%PDF-1.4\n";
  const letak = obj.map((o, i) => { const p = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const xref = pdf.length;
  pdf += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${letak.map(p => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${obj.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([Uint8Array.from(pdf, c => c.charCodeAt(0) & 255)], { type: "application/pdf" });
}
function muatBlob(nama, blob) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nama; a.click();
}
const hantarPdf = (nama, baris, kongsi) => keluarFail(nama, binaPdf(baris), kongsi);
function keluarFail(nama, blob, kongsi) {
  const fail = new File([blob], nama, { type: blob.type });
  if (kongsi && navigator.canShare?.({ files: [fail] })) return navigator.share({ files: [fail] }).catch(() => {});
  if (kongsi) alert(t("Browser ini tidak boleh kongsi fail. PDF dimuat turun; lampirkan di WhatsApp.", "This browser cannot share files. The PDF is downloaded; attach it in WhatsApp."));
  muatBlob(nama, blob);
}

/* ---------- Dokumen pesanan ---------- */
const EMEL_KEDAI = "fapetalsgallery@gmail.com";
const subJumlah = j => j.item.reduce((s, i) => s + i.harga * i.qty, 0);
const jumlahOrder = j => jumlahItem(j) + (j.pos || 0);
const diterima = j => j.bayar !== false ? jumlahOrder(j) : (j.deposit || 0);
const baki = j => Math.max(0, jumlahOrder(j) - diterima(j));
const tajukDok = { sh: ["QUO", "Sebut harga", "Quotation"], inv: ["INV", "Invois", "Invoice"], resit: ["RCT", "Resit", "Receipt"] };
function noDok(awalan, j) {
  const m = /^FAPG0*(\d+)$/i.exec(j.no || "");
  const n = m ? m[1].padStart(4, "0") : (j.no || j.id).replace(/^FA-/, "").toUpperCase().slice(-6);
  return `FAPG/${awalan}/${(j.tarikh || isoTarikh(new Date())).slice(2, 4)}/${n}`;
}
const namaDok = (jenis, j) => `${noDok(tajukDok[jenis][0], j).replace(/\//g, "-")}.pdf`;
function barisRingkasan(jenis, j) {
  const r = [["SUB TOTAL", subJumlah(j)]];
  if (j.diskaun) r.push(["DISCOUNT", j.diskaun]);
  if (j.pos) r.push(["SHIPPING", j.pos]);
  r.push(["TOTAL", jumlahOrder(j), true]);
  if (jenis === "inv" && diterima(j) > 0) {
    if (j.bayar !== false) r.push(["PAID", diterima(j), true]);
    else r.push(["DEPOSIT", j.deposit, true]);
    r.push(["BALANCE", baki(j), true]);
  }
  if (jenis === "resit") r.push(["PAID", diterima(j), true], ...(baki(j) > 0.004 ? [["BALANCE", baki(j), true]] : []));
  return r;
}
// Teks ringkas untuk WhatsApp
function barisDok(jenis, j) {
  const [awalan, ms, en] = tajukDok[jenis], arahan = kew.tetapan?.bayaran?.trim();
  return [
    { kiri: "FA PETALS GALLERY" },
    { kiri: t(ms, en), kanan: noDok(awalan, j) },
    { kiri: `${t("Kepada", "To")}: ${j.nama}` },
    ...(j.perlu ? [{ kiri: `${t("Tarikh diperlukan", "Date needed")}: ${j.perlu}` }] : []),
    ...j.item.map(i => ({ kiri: `${i.nama} x ${i.qty} @ ${rm(i.harga)}`, kanan: rm(i.harga * i.qty) })),
    ...barisRingkasan(jenis, j).map(([label, nilai]) => ({ kiri: label, kanan: rm(nilai) })),
    ...(jenis === "sh" ? [{ kiri: t("Sebut harga ini belum mengesahkan tempahan. Sila sahkan melalui WhatsApp.", "This quotation does not confirm a booking. Please confirm on WhatsApp.") }] : []),
    ...(jenis !== "resit" && arahan ? [{ kiri: t("Maklumat bayaran:", "Payment details:") }, { kiri: arahan }] : []),
    { kiri: t("Terima kasih!", "Thank you!") }
  ];
}

/* ---------- PDF ikut design kedai ---------- */
let asetDok = null;
function muatAset() {
  if (asetDok) return asetDok;
  const gambar = src => new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = src; });
  const huruf = (nama, src, opsyen) => new FontFace(nama, `url(${src})`, opsyen).load().then(f => document.fonts.add(f));
  asetDok = Promise.all([gambar("dok-sh.jpg"), gambar("dok-inv.jpg"), gambar("dok-resit.jpg"),
    huruf("DokTeks", "dok-teks.ttf", { weight: "400 700" }), huruf("DokNama", "dok-nama.ttf")])
    .then(([sh, inv, resit]) => ({ sh, inv, resit }));
  asetDok.catch(() => { asetDok = null; });
  return asetDok;
}
const rmDok = n => "RM " + n.toFixed(2);
// Koordinat ikut helaian 745 x 1053 (A4)
function lukisDok(jenis, j, latar) {
  const halaman = [];
  let x, c;
  const huruf = (saiz, berat = 400, keluarga = "DokTeks", jarak = 0) => { x.font = `${berat} ${saiz}px ${keluarga}, serif`; if ("letterSpacing" in x) x.letterSpacing = jarak + "px"; };
  const teks = (s, kiri, y, jajar = "left", lebar) => { x.textAlign = jajar; lebar ? x.fillText(s, kiri, y, lebar) : x.fillText(s, kiri, y); };
  const garis = y => x.fillRect(74, y, 596, 1.8);
  const lipat = (s, lebar) => String(s).split("\n").flatMap(baris => {
    const hasil = [""];
    baris.split(/\s+/).forEach(p => {
      const i = hasil.length - 1, cuba = (hasil[i] + " " + p).trim();
      if (hasil[i] && x.measureText(cuba).width > lebar) hasil.push(p); else hasil[i] = cuba;
    });
    return hasil.filter(Boolean);
  });
  const jadual = () => {
    garis(397); garis(464); huruf(20, 500, "DokTeks", 2);
    teks("DESCRIPTION", 74, 440); teks("PRICE", 333, 440); teks("QTY", 458, 440); teks("TOTAL", 574, 440);
  };
  const baru = () => {
    c = document.createElement("canvas"); c.width = 1241; c.height = 1754; halaman.push(c);
    x = c.getContext("2d"); x.drawImage(latar, 0, 0, 1241, 1754); x.scale(1241 / 745, 1241 / 745); x.fillStyle = "#111";
    const tajuk = tajukDok[jenis][2];
    huruf(18); teks(`${tajuk} To :`, 74, 314); teks(`${tajuk} No : ${noDok(tajukDok[jenis][0], j)}`, 426, 314, "left", 290);
    const d = new Date();
    teks("Date", 426, 336); teks(`: ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`, 500, 336);
    if (j.perlu) { teks("Needed", 426, 358); teks(`: ${j.perlu.split("-").reverse().map(Number).join("/")}`, 500, 358); }
    huruf(22, 400, "DokNama", 1); teks(String(j.nama || "-").toUpperCase(), 74, 345, "left", 340);
    huruf(14.5, 400, "DokTeks", .4);
    lipat([j.alamat, j.tel].filter(Boolean).join("\n"), 340).slice(0, 2).forEach((s, i) => teks(s, 76, 367 + i * 18, "left", 340));
    huruf(15); teks("+6017-6450729", 317, 823); teks(EMEL_KEDAI, 317, 852);
    jadual();
  };
  baru();
  x.save(); huruf(15.5, 400, "DokTeks", .6);
  const item = j.item.map(i => ({ ...i, baris: lipat(i.nama, 235).slice(0, 3) }));
  x.restore();
  const ringkasan = barisRingkasan(jenis, j), arahan = jenis === "resit" ? "" : (kew.tetapan?.bayaran || "").trim();
  const jarakR = ringkasan.length > 4 ? 30 : 37;
  const garisMaks = 796 - 38 - (ringkasan.length - 1) * jarakR;
  const tambahan = item.reduce((s, i) => s + (i.baris.length - 1) * 18, 0);
  // jarak baris: lega seperti design (52), dirapatkan jika item banyak
  const jarak = item.length > 1 ? Math.max(30, Math.min(52, (garisMaks - 530 - tambahan) / (item.length - 1))) : 52;
  let y = 499, akhir = 499;
  item.forEach((i, n) => {
    const tinggi = (i.baris.length - 1) * 18, selepas = item.length - n - 1;
    if (y + tinggi + 31 > (selepas ? 780 : garisMaks)) { garis(akhir + 24); baru(); y = 499; }
    huruf(15.5, 400, "DokTeks", .6);
    i.baris.forEach((s, k) => teks(s, 74, y + k * 18, "left", 245));
    teks(rmDok(i.harga), 405, y, "right"); teks(String(i.qty), 479, y, "center"); teks(rmDok(i.harga * i.qty), 667, y, "right");
    akhir = y + tinggi; y = akhir + jarak;
  });
  const bawah = Math.min(garisMaks, Math.max(akhir + 31, 634));
  garis(bawah);
  ringkasan.forEach(([label, nilai, tebal], n) => {
    const yy = bawah + 38 + n * jarakR;
    huruf(16.5, 700, "DokTeks", .4); teks(label, 449, yy);
    huruf(16.5, tebal ? 700 : 400, "DokTeks", .8); teks(rmDok(nilai), 667, yy, "right");
  });
  if (jenis === "resit" && baki(j) <= 0.004) {
    x.save(); x.translate(560, bawah + 38 + ringkasan.length * jarakR + 26); x.rotate(-0.17);
    x.strokeStyle = x.fillStyle = "#b8437c"; x.globalAlpha = .85;
    x.lineWidth = 4; x.strokeRect(-72, -31, 144, 62); x.lineWidth = 1.5; x.strokeRect(-65, -24, 130, 48);
    huruf(34, 700, "DokTeks", 5); teks("PAID", 0, 12, "center"); x.restore(); x.fillStyle = "#111";
  }
  if (arahan) {
    huruf(15.5, 700, "DokTeks", .8); teks("Send Payment To :", 74, bawah + 46);
    huruf(14.5, 400, "DokTeks", .3);
    lipat(arahan, 350).slice(0, 6).forEach((s, i) => teks(s, 74, bawah + 82 + i * 19, "left", 355));
  }
  if (jenis === "sh") {
    huruf(12.5);
    teks("This quotation does not confirm a booking. Please confirm on WhatsApp.", 372, 798, "center");
  }
  return halaman;
}
function pdfGambar(halaman) {
  const obj = ["<</Type/Catalog/Pages 2 0 R>>", ""];
  const anak = halaman.map(c => {
    const jpg = atob(c.toDataURL("image/jpeg", .9).split(",")[1]);
    obj.push(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n${jpg}\nendstream`);
    const img = obj.length, isi = "q 595 0 0 842 0 0 cm /G Do Q";
    obj.push(`<</Length ${isi.length}>>stream\n${isi}\nendstream`);
    const kandungan = obj.length;
    obj.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</G ${img} 0 R>>>>/Contents ${kandungan} 0 R>>`);
    return `${obj.length} 0 R`;
  });
  obj[1] = `<</Type/Pages/Kids[${anak.join(" ")}]/Count ${anak.length}>>`;
  let pdf = "%PDF-1.4\n";
  const letak = obj.map((o, i) => { const p = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const xref = pdf.length;
  pdf += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${letak.map(p => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${obj.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([Uint8Array.from(pdf, ch => ch.charCodeAt(0) & 255)], { type: "application/pdf" });
}
async function hantarDok(jenis, j, kongsi) {
  try {
    const aset = await muatAset();
    keluarFail(namaDok(jenis, j), pdfGambar(lukisDok(jenis, j, aset[jenis])), kongsi);
  } catch (ralat) {
    console.error(ralat);
    alert(t("Gagal jana PDF. Pastikan semua fail dok-... sudah diupload.", "Could not create the PDF. Make sure all the dok-... files are uploaded."));
  }
}
function teksDok(jenis, j) {
  return barisDok(jenis, j).filter(b => !b.garis && b.kiri).map(b => b.kanan ? `${b.kiri}: ${b.kanan}` : b.kiri).join("\n");
}
const waPelanggan = (tel, teks) => {
  let n = String(tel || "").replace(/\D/g, "");
  if (n.startsWith("0")) n = "6" + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(teks)}`;
};
const butangDok = j => (muatAset().catch(() => {}), `<div class="kotak-dok"><b>${t("Dokumen", "Documents")}</b>${Object.keys(tajukDok).map(jenis => {
  const label = t(tajukDok[jenis][1], tajukDok[jenis][2]);
  if (jenis === "resit" && !(diterima(j) > 0)) return `<p><small>${t("Resit hanya selepas deposit atau bayaran direkod.", "A receipt is available once a deposit or payment is recorded.")}</small></p>`;
  return `<p>${label}<br><button type="button" class="ikon" data-d="muat" data-jenis="${jenis}" data-id="${j.id}">⬇️ PDF</button>
    <button type="button" class="ikon" data-d="kongsi" data-jenis="${jenis}" data-id="${j.id}">📤 ${t("Kongsi PDF", "Share PDF")}</button>
    <a class="ikon" target="_blank" rel="noreferrer" href="${esc(waPelanggan(j.tel, teksDok(jenis, j)))}">💬 WhatsApp</a></p>`;
}).join("")}</div>`);

function failKalendar(j) {
  const hari = j.perlu.replace(/-/g, "");
  const teks = s => bersih(s).replace(/[\\;,]/g, "\\$&");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FA Petals Gallery//MS", "BEGIN:VEVENT", `UID:${j.id}@fapetals`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART;VALUE=DATE:${hari}`, `SUMMARY:${teks("Tempahan " + j.nama)}`, `DESCRIPTION:${teks(j.item.map(i => i.nama + " x" + i.qty).join(", ") + " | Baki " + rm(baki(j)))}`,
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Reminder", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-d]");
  if (!b || !dibuka()) return;
  const j = kew.jualan.find(x => x.id === b.dataset.id);
  if (!j) return;
  if (b.dataset.d === "ics") return muatBlob(`tempahan-${j.perlu}.ics`, new Blob([failKalendar(j)], { type: "text/calendar" }));
  hantarDok(b.dataset.jenis, j, b.dataset.d === "kongsi");
});
