// Tempahan & peringatan, stok bahan, gaji staf & payslip, laporan untung.
let bulanGaji = "";
const aktifOrder = j => j.perlu && !["selesai", "batal", "sebutharga"].includes(j.status);
const hariLagi = tarikh => Math.round((new Date(tarikh) - new Date(isoTarikh(new Date()))) / 864e5);
const simpanSemula = () => { simpanPeti(); const y = scrollY; papar(); scrollTo(0, y); };
const buang = (senarai, id) => { kew[senarai] = kew[senarai].filter(x => x.id !== id); kew.padam = { ...kew.padam, [id]: Date.now() }; simpanSemula(); };
const angka = s => String(s).trim() === "" ? 0 : nombor(s);

function peringatanAdmin() {
  const dekat = kew.jualan.filter(j => aktifOrder(j) && hariLagi(j.perlu) <= 3).length;
  const rendah = (kew.stok || []).filter(s => s.qty <= s.min).length;
  return dekat || rendah ? `<div class="sempit nota">${dekat ? `🔔 <a href="#admin-tempahan">${t(`${dekat} tempahan dalam 3 hari atau sudah lewat`, `${dekat} booking(s) due within 3 days or overdue`)}</a><br>` : ""}${rendah ? `📦 <a href="#admin-stok">${t(`${rendah} stok hampir habis`, `${rendah} stock item(s) running low`)}</a>` : ""}</div>` : "";
}

function halamanTempahan() {
  const list = kew.jualan.filter(aktifOrder).sort((a, b) => a.perlu.localeCompare(b.perlu));
  return `<div class="sempit"><h1>${t("Tempahan & Peringatan", "Bookings & Reminders")}</h1>
    <p class="nota">${t("Peringatan WhatsApp tidak dihantar automatik: tekan butang, semak mesej, kemudian tekan Send. Untuk penggera di telefon, tambah ke kalendar.", "WhatsApp reminders are not sent automatically: tap a button, check the message, then tap Send. For a phone alarm, add it to your calendar.")}</p>
    <p><a class="btn penuh" href="#admin-order">+ ${t("Tempahan baharu", "New booking")}</a></p>
    ${list.map(j => {
      const n = hariLagi(j.perlu);
      const bila = n < 0 ? t("LEWAT", "OVERDUE") : n === 0 ? t("HARI INI", "TODAY") : `${n} ${t("hari lagi", "day(s) left")}`;
      const tempah = `${t("Hai", "Hi")} ${j.nama}, ${t("ini peringatan untuk tempahan anda di FA Petals Gallery pada", "this is a reminder of your FA Petals Gallery booking on")} ${j.perlu}.`;
      const bayar = `${t("Hai", "Hi")} ${j.nama}, ${t("baki bayaran untuk tempahan anda ialah", "the balance for your booking is")} ${rm(baki(j))} (${noDok("INV", j)}). ${t("Selepas bayar, sila hantar resit di sini. Terima kasih.", "After paying, please send the receipt here. Thank you.")}${kew.tetapan?.bayaran ? "\n" + kew.tetapan.bayaran : ""}`;
      return `<div class="kad"><b>${esc(j.perlu)}</b> · <span class="label ${n <= 1 ? "ralat" : ""}">${bila}</span><p>${esc(j.nama)} · ${esc(j.tel || "-")}<br><small>${esc(j.item.map(i => `${i.nama} x${i.qty}`).join(", "))}</small><br>${t("Jumlah", "Total")}: ${rm(jumlahOrder(j))} · ${t("Baki", "Balance")}: <b>${rm(baki(j))}</b></p>
        <a class="ikon" target="_blank" rel="noreferrer" href="${esc(waPelanggan(j.tel, tempah))}">🔔 ${t("Ingatkan tempahan", "Booking reminder")}</a>
        ${baki(j) > 0 ? `<a class="ikon" target="_blank" rel="noreferrer" href="${esc(waPelanggan(j.tel, bayar))}">💰 ${t("Ingatkan bayaran", "Payment reminder")}</a>` : ""}
        <button type="button" class="ikon" data-d="ics" data-id="${j.id}">📅 ${t("Kalendar", "Calendar")}</button></div>`;
    }).join("") || `<p class="kad">${t("Tiada tempahan akan datang.", "No upcoming bookings.")}</p>`}
    <h2>${t("Maklumat pada invois", "Invoice details")}</h2>
    <form id="tetapanDok" class="kad">
      <label>${t("Alamat kedai (pilihan)", "Shop address (optional)")}<textarea name="alamat">${esc(kew.tetapan?.alamat || "")}</textarea></label>
      <label>${t("Maklumat bayaran: nama bank, no. akaun, nama pemilik (pilihan)", "Payment details: bank, account number, holder (optional)")}<textarea name="bayaran">${esc(kew.tetapan?.bayaran || "")}</textarea></label>
      <button class="btn penuh">${t("Simpan", "Save")}</button></form></div>`;
}

function halamanStok() {
  const list = [...(kew.stok || [])].sort((a, b) => a.nama.localeCompare(b.nama));
  return `<div class="sempit"><h1>${t("Stok Bahan", "Material Stock")}</h1>
    <form id="stokBahan" class="kad">${medanForm("nama", t("Nama bahan", "Material name"))}
      <div class="dua">${medanForm("qty", t("Kuantiti", "Quantity"), 'inputmode="decimal"')}${medanForm("unit", "Unit", `placeholder="${t("pcs, gulung", "pcs, rolls")}"`)}</div>
      ${medanForm("min", t("Amaran bila tinggal", "Warn when down to"), 'inputmode="decimal" value="5"')}
      <button class="btn penuh">+ ${t("Tambah stok", "Add stock item")}</button></form>
    <p><small>${t("Stok tidak ditolak automatik. Kemas kini selepas guna atau beli.", "Stock is not deducted automatically. Update it after using or buying.")}</small></p>
    ${list.map(s => `<div class="kad"><b>${esc(s.nama)}</b> ${s.qty <= s.min ? `<span class="label ralat">${t("Hampir habis", "Low")}</span>` : ""}
      <label>${t("Baki", "Left")} (${esc(s.unit || "unit")})<input inputmode="decimal" data-bahan="${s.id}" value="${s.qty}"></label>
      <button type="button" class="ikon" data-u="tolak" data-id="${s.id}">−1</button> <button type="button" class="ikon" data-u="tambah" data-id="${s.id}">+1</button>
      <button type="button" class="ikon" data-u="padamstok" data-id="${s.id}" aria-label="${t("Padam", "Delete")}">🗑️</button></div>`).join("")}</div>`;
}

const kasar = s => s.asas + s.elaun + s.ot;
const potongan = s => s.kwsp + s.socso + s.eis + s.lain;
function barisSlip(s) {
  const b = (kiri, n) => ({ kiri, kanan: rm(n) });
  return [
    { kiri: "FA PETALS GALLERY", tebal: true, saiz: 16 }, ...(kew.tetapan?.alamat ? [{ kiri: kew.tetapan.alamat }] : []), {},
    { kiri: `${t("SLIP GAJI", "PAYSLIP")} ${s.bulan}`, tebal: true, saiz: 14 },
    { kiri: `${t("Nama", "Name")}: ${s.nama}` }, ...(s.jawatan ? [{ kiri: `${t("Jawatan", "Position")}: ${s.jawatan}` }] : []),
    { kiri: `${t("Tarikh dikeluarkan", "Issued")}: ${s.tarikh}` }, { garis: true },
    { kiri: t("PENDAPATAN", "EARNINGS"), tebal: true }, b(t("Gaji asas", "Basic salary"), s.asas), b(t("Elaun", "Allowance"), s.elaun), b(t("Kerja lebih masa", "Overtime"), s.ot), b(t("Jumlah pendapatan", "Gross pay"), kasar(s)), {},
    { kiri: t("POTONGAN", "DEDUCTIONS"), tebal: true }, b("KWSP / EPF", s.kwsp), b("PERKESO / SOCSO", s.socso), b("SIP / EIS", s.eis), b(t("Lain-lain", "Others"), s.lain), b(t("Jumlah potongan", "Total deductions"), potongan(s)), { garis: true },
    { kiri: t("GAJI BERSIH", "NET PAY"), kanan: rm(kasar(s) - potongan(s)), tebal: true, saiz: 13 }
  ];
}
function halamanGaji() {
  const kini = isoTarikh(new Date()).slice(0, 7);
  bulanGaji = bulanGaji || kini;
  const staf = kew.staf || [], slip = (kew.slip || []).filter(s => s.bulan === bulanGaji);
  return `<div class="sempit"><h1>${t("Gaji Staf", "Staff Payroll")}</h1>
    <form id="stafBaru" class="kad">${medanForm("nama", t("Nama staf", "Staff name"))}${medanForm("jawatan", t("Jawatan", "Position"))}${medanForm("asas", t("Gaji asas (RM)", "Basic salary (RM)"), 'inputmode="decimal"')}
      <button class="btn penuh">+ ${t("Tambah staf", "Add staff")}</button></form>
    ${staf.map(s => `<p class="jumlah"><span>${esc(s.nama)} · ${rm(s.asas)}</span><button type="button" class="ikon" data-u="padamstaf" data-id="${s.id}" aria-label="${t("Padam", "Delete")} ${esc(s.nama)}">🗑️</button></p>`).join("")}
    ${staf.length ? `<h2>${t("Jana payslip", "Generate payslip")}</h2>
    <form id="slipBaru" class="kad">
      <label>Staf<select name="staf">${staf.map(s => `<option value="${s.id}">${esc(s.nama)}</option>`).join("")}</select></label>
      <label>${t("Bulan gaji", "Pay month")}<input type="month" name="bulan" value="${bulanGaji}"></label>
      <div class="dua">${medanForm("elaun", t("Elaun", "Allowance"), 'inputmode="decimal"')}${medanForm("ot", t("Lebih masa", "Overtime"), 'inputmode="decimal"')}</div>
      <div class="dua">${medanForm("kwsp", t("Potongan KWSP", "EPF deduction"), 'inputmode="decimal"')}${medanForm("socso", t("Potongan PERKESO", "SOCSO deduction"), 'inputmode="decimal"')}</div>
      <div class="dua">${medanForm("eis", t("Potongan SIP", "EIS deduction"), 'inputmode="decimal"')}${medanForm("lain", t("Potongan lain", "Other deduction"), 'inputmode="decimal"')}</div>
      ${medanForm("majikan", t("Caruman majikan (jumlah KWSP+PERKESO+SIP, untuk laporan)", "Employer contributions (total, for reports)"), 'inputmode="decimal"')}
      <p class="nota">${t("Kadar caruman tidak dikira automatik. Semak jadual rasmi KWSP dan PERKESO.", "Contribution rates are not calculated automatically. Check the official EPF and SOCSO tables.")}</p>
      <button class="btn penuh">${t("Simpan payslip", "Save payslip")}</button></form>` : ""}
    <h2>Payslip</h2>
    <label>${t("Bulan", "Month")}<input type="month" id="bulanGaji" value="${bulanGaji}"></label>
    ${slip.map(s => `<div class="kad"><b>${esc(s.nama)}</b> · ${t("bersih", "net")} ${rm(kasar(s) - potongan(s))}<br>
      <button type="button" class="ikon" data-u="slip" data-id="${s.id}">⬇️ PDF</button> <button type="button" class="ikon" data-u="kongsislip" data-id="${s.id}">📤 ${t("Kongsi", "Share")}</button>
      <button type="button" class="ikon" data-u="padamslip" data-id="${s.id}" aria-label="${t("Padam", "Delete")}">🗑️</button></div>`).join("") || `<p>${t("Tiada payslip bulan ini.", "No payslips this month.")}</p>`}</div>`;
}

function barisLaporan(b) {
  const r = ringkasBulan(b), x = (kiri, n, tebal) => ({ kiri, kanan: duit(n), tebal });
  const jual = kew.jualan.filter(j => j.tarikh.startsWith(b) && j.bayar !== false && !["batal", "sebutharga"].includes(j.status));
  return [
    { kiri: "FA PETALS GALLERY", tebal: true, saiz: 16 }, { kiri: `${t("LAPORAN UNTUNG RUGI", "PROFIT AND LOSS REPORT")} ${b}`, tebal: true, saiz: 14 }, { kiri: `${t("Dijana", "Generated")}: ${isoTarikh(new Date())}` }, { garis: true },
    x(`Sales (${r.pesanan} ${t("pesanan dibayar", "paid orders")})`, r.sales), x(t("Kos item terjual", "Cost of items sold"), r.kosJual), x(t("Untung kasar", "Gross profit"), r.kasar, true),
    x(t("Perbelanjaan lain", "Other expenses"), r.lain), x(t("Gaji & caruman majikan", "Salaries & employer contributions"), r.gaji), { garis: true },
    x(r.bersih < 0 ? t("RUGI BERSIH", "NET LOSS") : t("UNTUNG BERSIH", "NET PROFIT"), r.bersih, true), {},
    x(t("Pembelian barang (tunai)", "Stock purchases (cash)"), r.barang),
    ...(r.tiadaKos ? [{ kiri: t(`Nota: ${r.tiadaKos} baris jualan tiada harga kos.`, `Note: ${r.tiadaKos} sale line(s) have no cost price.`) }] : []), {},
    { kiri: t("Senarai jualan", "Sales list"), tebal: true },
    ...jual.sort((p, q) => p.tarikh.localeCompare(q.tarikh)).map(j => x(`${j.tarikh}  ${j.nama || j.no || "-"}`, jumlahItem(j)))
  ];
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-u]");
  if (!b || !dibuka()) return;
  const { u, id } = b.dataset;
  if (u === "tolak" || u === "tambah") { const s = kew.stok.find(x => x.id === id); s.qty = Math.max(0, +(s.qty + (u === "tambah" ? 1 : -1)).toFixed(2)); s.u = Date.now(); simpanSemula(); }
  if (u === "padamstok" && confirm(t("Padam stok ini?", "Delete this stock item?"))) buang("stok", id);
  if (u === "padamstaf" && confirm(t("Padam staf ini? Payslip lama kekal.", "Delete this staff member? Old payslips stay."))) buang("staf", id);
  if (u === "padamslip" && confirm(t("Padam payslip ini?", "Delete this payslip?"))) buang("slip", id);
  if (u === "slip" || u === "kongsislip") { const s = kew.slip.find(x => x.id === id); hantarPdf(`payslip-${s.bulan}-${s.nama.replace(/[^\w]+/g, "-")}.pdf`, barisSlip(s), u === "kongsislip"); }
  if (u === "laporan" || u === "kongsilaporan") hantarPdf(`laporan-${kewBulan}.pdf`, barisLaporan(kewBulan), u === "kongsilaporan");
});
document.addEventListener("change", e => {
  if (!dibuka()) return;
  if (e.target.id === "bulanGaji" && e.target.value) { bulanGaji = e.target.value; papar(); }
  const id = e.target.dataset.bahan;
  if (id) {
    const n = nombor(e.target.value);
    if (!e.target.value.trim() || !(n >= 0)) { alert(t("Masukkan nombor sahaja.", "Numbers only.")); return papar(); }
    Object.assign(kew.stok.find(x => x.id === id), { qty: n, u: Date.now() }); simpanSemula();
  }
});
document.addEventListener("submit", e => {
  const f = e.target;
  if (!dibuka() || !["tetapanDok", "stokBahan", "stafBaru", "slipBaru"].includes(f.id)) return;
  const v = Object.fromEntries(new FormData(f));
  if (f.id === "tetapanDok") { kew.tetapan = { alamat: v.alamat.trim(), bayaran: v.bayaran.trim(), u: Date.now() }; simpanSemula(); return alert(t("Disimpan.", "Saved.")); }
  if (f.id === "stokBahan") {
    const qty = nombor(v.qty), min = angka(v.min);
    if (!v.nama.trim() || !v.qty.trim() || !(qty >= 0) || !(min >= 0)) return alert(t("Isi nama dan kuantiti.", "Enter a name and quantity."));
    kew.stok = [...(kew.stok || []), { id: idBaru(), nama: v.nama.trim(), unit: v.unit.trim(), qty, min, u: Date.now() }];
  }
  if (f.id === "stafBaru") {
    const asas = nombor(v.asas);
    if (!v.nama.trim() || !v.asas.trim() || !(asas >= 0)) return alert(t("Isi nama dan gaji asas.", "Enter a name and basic salary."));
    kew.staf = [...(kew.staf || []), { id: idBaru(), nama: v.nama.trim(), jawatan: v.jawatan.trim(), asas, u: Date.now() }];
  }
  if (f.id === "slipBaru") {
    const s = kew.staf.find(x => x.id === v.staf), nilai = {};
    for (const k of ["elaun", "ot", "kwsp", "socso", "eis", "lain", "majikan"]) { nilai[k] = angka(v[k]); if (!(nilai[k] >= 0)) return alert(t("Masukkan nombor sahaja.", "Numbers only.")); }
    if (!v.bulan) return alert(t("Pilih bulan.", "Choose a month."));
    const rekod = { id: idBaru(), stafId: s.id, nama: s.nama, jawatan: s.jawatan, bulan: v.bulan, asas: s.asas, ...nilai, tarikh: isoTarikh(new Date()), u: Date.now() };
    if (potongan(rekod) > kasar(rekod)) return alert(t("Potongan melebihi pendapatan.", "Deductions exceed earnings."));
    const lama = (kew.slip || []).find(x => x.stafId === s.id && x.bulan === v.bulan);
    if (lama && !confirm(t("Payslip bulan ini sudah ada. Ganti?", "A payslip for this month exists. Replace it?"))) return;
    if (lama) kew.padam = { ...kew.padam, [lama.id]: Date.now() };
    kew.slip = [...(kew.slip || []).filter(x => x !== lama), rekod];
    bulanGaji = v.bulan;
  }
  simpanSemula();
});
