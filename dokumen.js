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
function hantarPdf(nama, baris, kongsi) {
  const blob = binaPdf(baris), fail = new File([blob], nama, { type: blob.type });
  if (kongsi && navigator.canShare?.({ files: [fail] })) return navigator.share({ files: [fail] }).catch(() => {});
  if (kongsi) alert(t("Browser ini tidak boleh kongsi fail. PDF dimuat turun; lampirkan di WhatsApp.", "This browser cannot share files. The PDF is downloaded; attach it in WhatsApp."));
  muatBlob(nama, blob);
}

/* ---------- Dokumen pesanan ---------- */
const jumlahOrder = j => jumlahItem(j) + (j.pos || 0);
const diterima = j => j.bayar !== false ? jumlahOrder(j) : (j.deposit || 0);
const baki = j => Math.max(0, jumlahOrder(j) - diterima(j));
const noDok = (awalan, j) => `${awalan}-${(j.no || j.id).replace(/^FA-/, "").toUpperCase().slice(-6)}`;
const tajukDok = { sh: ["SH", "SEBUT HARGA", "QUOTATION"], inv: ["INV", "INVOIS", "INVOICE"], resit: ["RS", "RESIT", "RECEIPT"] };
const namaDok = (jenis, j) => `${noDok(tajukDok[jenis][0], j)}.pdf`;
function barisDok(jenis, j) {
  const [awalan, ms, en] = tajukDok[jenis], arahan = kew.tetapan?.bayaran?.trim(), alamatKedai = kew.tetapan?.alamat?.trim();
  return [
    { kiri: "FA PETALS GALLERY", tebal: true, saiz: 16 }, { kiri: "WhatsApp +60176450729" }, ...(alamatKedai ? [{ kiri: alamatKedai }] : []), {},
    { kiri: t(ms, en), kanan: noDok(awalan, j), tebal: true, saiz: 14 },
    { kiri: `${t("Tarikh dikeluarkan", "Issued")}: ${isoTarikh(new Date())}` },
    { kiri: `${t("Kepada", "To")}: ${j.nama}${j.tel ? " (" + j.tel + ")" : ""}` },
    ...(j.alamat ? [{ kiri: `${t("Alamat", "Address")}: ${j.alamat}` }] : []),
    ...(j.perlu ? [{ kiri: `${t("Tarikh diperlukan", "Date needed")}: ${j.perlu}` }] : []),
    { garis: true },
    ...j.item.map(i => ({ kiri: `${i.nama} x ${i.qty} @ ${rm(i.harga)}`, kanan: rm(i.harga * i.qty) })),
    ...(j.pos ? [{ kiri: t("Caj pos", "Shipping"), kanan: rm(j.pos) }] : []),
    { garis: true },
    { kiri: t("JUMLAH", "TOTAL"), kanan: rm(jumlahOrder(j)), tebal: true, saiz: 13 },
    ...(jenis === "sh" ? [{}, { kiri: t("Sebut harga ini belum mengesahkan tempahan. Sila sahkan melalui WhatsApp.", "This quotation does not confirm a booking. Please confirm on WhatsApp.") }]
      : [{ kiri: t("Bayaran diterima", "Amount received"), kanan: rm(diterima(j)) }, { kiri: t("Baki", "Balance"), kanan: rm(baki(j)), tebal: true }]),
    ...(jenis !== "resit" && arahan ? [{}, { kiri: t("Maklumat bayaran:", "Payment details:"), tebal: true }, { kiri: arahan }] : []),
    {}, { kiri: t("Terima kasih!", "Thank you!") }
  ];
}
function teksDok(jenis, j) {
  return barisDok(jenis, j).filter(b => !b.garis && b.kiri).map(b => b.kanan ? `${b.kiri}: ${b.kanan}` : b.kiri).join("\n");
}
const waPelanggan = (tel, teks) => {
  let n = String(tel || "").replace(/\D/g, "");
  if (n.startsWith("0")) n = "6" + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(teks)}`;
};
const butangDok = j => `<div class="kotak-dok"><b>${t("Dokumen", "Documents")}</b>${Object.keys(tajukDok).map(jenis => {
  const label = t(tajukDok[jenis][1], tajukDok[jenis][2]);
  if (jenis === "resit" && !(diterima(j) > 0)) return `<p><small>${t("Resit hanya selepas deposit atau bayaran direkod.", "A receipt is available once a deposit or payment is recorded.")}</small></p>`;
  return `<p>${label}<br><button type="button" class="ikon" data-d="muat" data-jenis="${jenis}" data-id="${j.id}">⬇️ PDF</button>
    <button type="button" class="ikon" data-d="kongsi" data-jenis="${jenis}" data-id="${j.id}">📤 ${t("Kongsi PDF", "Share PDF")}</button>
    <a class="ikon" target="_blank" rel="noreferrer" href="${esc(waPelanggan(j.tel, teksDok(jenis, j)))}">💬 WhatsApp</a></p>`;
}).join("")}</div>`;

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
  hantarPdf(namaDok(b.dataset.jenis, j), barisDok(b.dataset.jenis, j), b.dataset.d === "kongsi");
});
