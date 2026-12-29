// Bahan mentah dan kalkulator kos (Bill of Materials). Disimpan dalam peti terenkripsi.
const UNIT = { pcs: ["pcs", 1], batang: ["batang", 1], m: ["panjang", 100], cm: ["panjang", 1], g: ["berat", 1], kg: ["berat", 1000], ml: ["isipadu", 1], L: ["isipadu", 1000], roll: ["roll", 1], helai: ["helai", 1], set: ["set", 1], botol: ["botol", 1] };
const unitSerasi = u => Object.keys(UNIT).filter(k => UNIT[k][0] === UNIT[u][0]);
const sen = n => "RM " + (n !== 0 && Math.abs(n) < 1 ? n.toFixed(3) : n.toFixed(2));
const kosUnit = b => b.kuantiti > 0 ? (b.harga + (b.pos || 0)) / b.kuantiti : 0;
const cariBahan = id => (kew.bahan || []).find(b => b.id === id);
const cariKiraan = id => (kew.kiraan || []).find(k => k.id === id);
let bahanEdit = null, edKira = null, cariBhn = "";

// Ikut "Calculator Sheet": upah = kos bahan, untung = kos bahan / 1.5, kecuali diisi sendiri.
// Kos satu baris (bahan sahaja). null = bahan/bunga sudah dipadam.
function kosBaris(x, dilalui = new Set()) {
  if (x.t === "lain") return x.kos;
  if (x.t === "bahan") { const b = cariBahan(x.id); return b && UNIT[x.unit][0] === UNIT[b.unit][0] ? x.qty * kosUnit(b) * UNIT[x.unit][1] / UNIT[b.unit][1] : null; }
  const k = cariKiraan(x.id);
  return !k || dilalui.has(k.id) ? null : x.qty * jumlahKira(k, new Set([...dilalui, k.id])).bahan;
}
const kosong = v => v === "" || v === undefined || v === null;
function jumlahKira(k, dilalui) {
  let terus = 0, bahanAnak = 0, upahAnak = 0, untungAnak = 0, hilang = false;
  for (const x of k.baris) {
    if (x.t !== "bunga") { const n = kosBaris(x, dilalui); if (n === null) hilang = true; else terus += n; continue; }
    const anak = cariKiraan(x.id);
    if (!anak || dilalui.has(anak.id)) { hilang = true; continue; }
    const r = jumlahKira(anak, new Set([...dilalui, anak.id]));
    bahanAnak += x.qty * r.bahan; upahAnak += x.qty * r.upah; untungAnak += x.qty * r.untung; hilang ||= r.hilang;
  }
  const bahan = terus + bahanAnak;
  const upah = kosong(k.upah) ? upahAnak + terus : k.upah;
  const untung = kosong(k.untung) ? untungAnak + terus / 1.5 : k.untung;
  const overhead = (bahan + upah) * (Number(k.overhead) || 0) / 100;
  const utiliti = (bahan + upah) * (Number(kosong(k.utiliti) ? kew.tetapan?.utiliti : k.utiliti) || 0) / 100;
  return { bahan, upah, untung, overhead, utiliti, kos: bahan + upah + overhead + utiliti, cadangan: bahan + upah + overhead + utiliti + untung, hilang };
}

/* ---------- Bahan mentah ---------- */
function pindahStokLama() {
  if (!kew.stok?.length) return;
  const baru = kew.stok.map(s => ({ id: s.id + "b", nama: s.nama, kategori: "", pembekal: "", harga: 0, kuantiti: 1, unit: UNIT[s.unit] ? s.unit : "pcs", stok: s.qty, min: s.min, nota: s.unit || "", u: Date.now() }));
  kew.padam = { ...kew.padam, ...Object.fromEntries(kew.stok.map(s => [s.id, Date.now()])) };
  kew.bahan = [...(kew.bahan || []), ...baru]; kew.stok = []; simpanPeti();
}
const pilihanUnit = (dipilih, senarai = Object.keys(UNIT)) => senarai.map(u => `<option ${u === dipilih ? "selected" : ""}>${u}</option>`).join("");
function borangBahan(b, ringkas) {
  const v = k => `value="${esc(b?.[k] ?? "")}"`;
  return `${medanForm("nama", t("Nama bahan", "Material name"), v("nama"))}
    ${ringkas ? "" : `<div class="dua">${medanForm("kategori", t("Kategori", "Category"), v("kategori"))}${medanForm("pembekal", t("Pembekal (pilihan)", "Supplier (optional)"), v("pembekal"))}</div>`}
    ${medanForm("harga", t("Harga dari supplier, jumlah (RM)", "Supplier price, total (RM)"), `inputmode="decimal" ${v("harga")}`)}
    ${medanForm("pos", t("Postage (RM, pilihan)", "Postage (RM, optional)"), `inputmode="decimal" ${v("pos")}`)}
    <div class="dua">${medanForm("kuantiti", t("Kuantiti dibeli", "Purchase quantity"), `inputmode="decimal" ${v("kuantiti")}`)}<label>Unit<select name="unit">${pilihanUnit(b?.unit || "pcs")}</select></label></div>
    ${ringkas ? "" : `<div class="dua">${medanForm("stok", t("Stok semasa (pilihan)", "Current stock (optional)"), `inputmode="decimal" ${v("stok")}`)}${medanForm("min", t("Stok minimum (pilihan)", "Minimum stock (optional)"), `inputmode="decimal" ${v("min")}`)}</div>
    <label>${t("Nota", "Notes")}<textarea name="nota">${esc(b?.nota || "")}</textarea></label>`}`;
}
function bacaBahan(f) {
  const v = n => f.elements[n]?.value.trim() ?? "";
  const harga = nombor(v("harga")), kuantiti = nombor(v("kuantiti"));
  const pilihan = n => v(n) === "" ? "" : nombor(v(n));
  if (!v("nama") || !v("harga") || !(harga >= 0) || !(kuantiti > 0)) { alert(t("Isi nama, harga dan kuantiti (lebih daripada 0).", "Enter name, price and a quantity above 0.")); return null; }
  const stok = pilihan("stok"), min = pilihan("min");
  if ([stok, min].some(n => n !== "" && !(n >= 0))) { alert(t("Stok mesti nombor.", "Stock must be a number.")); return null; }
  const pos = v("pos") === "" ? 0 : nombor(v("pos"));
  if (!(pos >= 0)) { alert(t("Postage mesti nombor.", "Postage must be a number.")); return null; }
  return { pos, nama: v("nama"), kategori: v("kategori"), pembekal: v("pembekal"), harga, kuantiti, unit: v("unit"), stok, min, nota: v("nota") };
}
const stokRendah = b => b.min !== "" && b.stok !== "" && b.stok <= b.min;
function lukisBahan() {
  const q = cariBhn.toLowerCase();
  $("#senaraiBahan").innerHTML = [...(kew.bahan || [])].sort((a, b) => a.nama.localeCompare(b.nama))
    .filter(b => !q || `${b.nama} ${b.kategori} ${b.pembekal}`.toLowerCase().includes(q))
    .map(b => `<div class="kad"><b>${esc(b.nama)}</b> ${stokRendah(b) ? `<span class="label ralat">${t("Hampir habis", "Low")}</span>` : ""}<br>
      <small>${[b.kategori, b.pembekal].filter(Boolean).map(esc).join(" · ")}</small>
      <p>(${rm(b.harga)} + postage ${rm(b.pos || 0)}) / ${b.kuantiti} ${b.unit} = <b>${sen(kosUnit(b))}</b> / ${b.unit}${b.stok !== "" ? `<br>${t("Stok", "Stock")}: ${b.stok} ${b.unit}` : ""}</p>
      <button type="button" class="ikon" data-m="editbahan" data-id="${b.id}">✏️ Edit</button> <button type="button" class="ikon" data-m="padambahan" data-id="${b.id}">🗑️</button></div>`).join("") || `<p>${t("Tiada bahan.", "No materials.")}</p>`;
}
function halamanBahan() {
  pindahStokLama();
  const b = cariBahan(bahanEdit);
  return `<div class="sempit"><h1>${t("Bahan Mentah & Stok", "Raw Materials & Stock")}</h1>
    <form id="bahanForm" class="kad"><h2>${b ? t("Edit bahan", "Edit material") : t("Tambah bahan", "Add material")}</h2>${borangBahan(b)}
      <p class="nota">${t("Untuk tape atau ribbon dalam gulung, isi panjang gulung dalam meter supaya boleh dikira ikut cm.", "For tape or ribbon rolls, enter the roll length in metres so it can be costed by cm.")}</p>
      <button class="btn penuh">${t("Simpan bahan", "Save material")}</button>
      ${b ? `<button type="button" class="btn putih penuh" data-m="batalbahan">${t("Batal edit", "Cancel edit")}</button>` : ""}</form>
    <input id="cariBhn" type="search" placeholder="${t("Cari bahan", "Search materials")}" value="${esc(cariBhn)}"><p></p>
    <div id="senaraiBahan"></div></div>`;
}

/* ---------- Kalkulator kos ---------- */
const kiraBaru = jenis => ({ id: null, nama: "", jenis, baris: [], upah: "", untung: "", kodProduk: "" });
function lukisJumlah() {
  // Tunjuk amaun auto dalam ruang Upah dan Untung yang kosong
  if (edKira) {
    const a = jumlahKira(edKira, new Set([edKira.id]));
    for (const k of ["upah", "untung"]) { const el = $(`[data-k-kira="${k}"]`); if (el) el.placeholder = `auto: ${a[k].toFixed(2)}`; }
  }
  if (!edKira || !$("#jumlahKos")) return;
  const r = jumlahKira(edKira, new Set([edKira.id]));
  edKira.baris.forEach((x, i) => { const el = $(`[data-nilai="${i}"]`); if (el) { const n = kosBaris(x, new Set([edKira.id])); el.textContent = n === null ? "⚠️" : sen(n); } });
  const p = [...TETAPAN.produk, ...drafStok.data].find(p => p.kod.toLowerCase() === edKira.kodProduk.toLowerCase());
  $("#jumlahKos").innerHTML = `<p class="jumlah"><span>${t("Kos bahan", "Material cost")}</span><span>${sen(r.bahan)}</span></p>
    <p class="jumlah"><span>${t("Upah", "Labour")}</span><span>${sen(r.upah)}</span></p>
    <p class="jumlah"><span>Overhead (${Number(edKira.overhead) || 0}%)</span><span>${sen(r.overhead)}</span></p>
    <p class="jumlah"><span>${t("Utiliti / elektrik", "Utilities / electricity")}</span><span>${sen(r.utiliti)}</span></p>
    <p class="jumlah besar"><span>${t("Kos pengeluaran", "Production cost")}</span><span>${rm(r.kos)}</span></p>
    <p class="jumlah"><span>${t("Untung", "Profit")}</span><span>${sen(r.untung)}</span></p>
    <p class="jumlah besar"><span>${t("Harga jual", "Sale price")}</span><span>${rm(r.cadangan)}</span></p>
    ${p ? `<p class="jumlah"><span>${t("Harga jual sekarang", "Current price")} ${esc(p.kod)}</span><span>${rm(p.harga)} (${t("untung", "profit")} ${duit(p.harga - r.kos)})</span></p>` : ""}
    ${r.hilang ? `<p class="ralat">${t("⚠️ Ada bahan yang sudah dipadam atau unit tidak sepadan.", "⚠️ A material was deleted or its unit no longer matches.")}</p>` : ""}`;
}
function barisKira(x, i) {
  const buang = `<button type="button" class="ikon" data-m="buangbaris" data-i="${i}" aria-label="${t("Buang", "Remove")}">✕</button>`;
  const nilai = `<b data-nilai="${i}"></b>`;
  if (x.t === "lain") return `<div class="baris-kos"><label>${t("Kos lain", "Custom cost")}<input data-b="${i}" data-kunci="nama" value="${esc(x.nama)}"></label><label>RM<input data-b="${i}" data-kunci="kos" inputmode="decimal" value="${x.kos || ""}"></label>${nilai}${buang}</div>`;
  const b = x.t === "bahan" ? cariBahan(x.id) : cariKiraan(x.id);
  return `<div class="baris-kos"><div><b>${esc(b?.nama || t("(dipadam)", "(deleted)"))}</b>${x.t === "bahan" && b ? `<br><small>${sen(kosUnit(b))} / ${b.unit}</small>` : ""}</div>
    <label>${t("Kuantiti", "Qty")}<input data-b="${i}" data-kunci="qty" inputmode="decimal" value="${x.qty || ""}"></label>
    ${x.t === "bahan" && b ? `<label>Unit<select data-b="${i}" data-kunci="unit">${pilihanUnit(x.unit, unitSerasi(b.unit))}</select></label>` : ""}${nilai}${buang}</div>`;
}
function editorKira() {
  const bahan = [...(kew.bahan || [])].sort((a, b) => a.nama.localeCompare(b.nama));
  const bunga = (kew.kiraan || []).filter(k => k.jenis === "bunga" && k.id !== edKira.id);
  const pilih = (id, label, list) => `<label>${label}<select data-tambah-kos="${id}"><option value="">${t("Pilih...", "Choose...")}</option>${list.map(x => `<option value="${x.id}">${esc(x.nama)}</option>`).join("")}</select></label>`;
  // Elak pusingan: costing yang sudah mengandungi costing ini tidak boleh dipilih
  const mengandungi = (k, id, lihat = new Set()) => k.baris.some(x => x.t === "bunga" && (x.id === id || (!lihat.has(x.id) && lihat.add(x.id) && cariKiraan(x.id) && mengandungi(cariKiraan(x.id), id, lihat))));
  const lain = (kew.kiraan || []).filter(k => k.jenis !== "bunga" && k.id !== edKira.id && !mengandungi(k, edKira.id)).sort((a, b) => a.nama.localeCompare(b.nama, undefined, { numeric: true }));
  return `<div class="kad" id="editorKira"><h2>${edKira.jenis === "bunga" ? t("Kos sekuntum bunga", "Single flower cost") : t("Kos bouquet / produk", "Bouquet / product cost")}</h2>
    <label>${t("Nama", "Name")}<input data-k-kira="nama" value="${esc(edKira.nama)}" placeholder="${edKira.jenis === "bunga" ? "Pipe Cleaner Rose" : "Premium Mixed Bouquet"}"></label>
    ${edKira.jenis === "bouquet" ? pilih("bunga", `+ ${t("Jenis bunga", "Flower type")}`, bunga) : ""}
    ${pilih("bunga", `+ ${t("Costing produk lain", "Other product costing")}`, lain)}
    ${pilih("bahan", `+ ${t("Bahan", "Material")}`, bahan)}
    <button type="button" class="ikon" data-m="koslain">+ ${t("Kos lain", "Custom cost")}</button>
    <details><summary>+ ${t("Bahan baharu", "New material")}</summary><form id="bahanPantas">${borangBahan(null, true)}<button class="btn putih penuh">${t("Simpan dan guna", "Save and use")}</button></form></details>
    ${edKira.baris.map(barisKira).join("")}
    <div class="dua"><label>${t("Upah (RM)", "Labour (RM)")}<input data-k-kira="upah" inputmode="decimal" placeholder="auto" value="${edKira.upah ?? ""}"></label><label>${t("Untung (RM)", "Profit (RM)")}<input data-k-kira="untung" inputmode="decimal" placeholder="auto" value="${edKira.untung ?? ""}"></label></div>
    <label>${t("Utiliti / elektrik % (kosong = lalai)", "Utilities / electricity % (blank = default)")}<input data-k-kira="utiliti" inputmode="decimal" placeholder="${kew.tetapan?.utiliti || 0}" value="${edKira.utiliti ?? ""}"></label>
    <label>Overhead %<input data-k-kira="overhead" inputmode="decimal" placeholder="0" value="${edKira.overhead ?? ""}"></label>
    <p><small>${t("Kosong = auto (ikut Excel). Nombor yang anda taip menjadi jumlah akhir.", "Blank = automatic (as in Excel). A number you type becomes the final total.")}</small></p>
    <label>${t("Kod produk di website (pilihan)", "Website product code (optional)")}<input data-k-kira="kodProduk" list="kodKos" value="${esc(edKira.kodProduk)}"></label>
    <datalist id="kodKos">${[...drafStok.data, ...TETAPAN.produk].map(p => `<option value="${esc(p.kod)}">${esc(p.nama)}</option>`).join("")}</datalist>
    <div id="jumlahKos"></div>
    <button type="button" class="btn penuh" data-m="simpankira">${t("Simpan kiraan", "Save costing")}</button>
    <button type="button" class="btn putih penuh" data-m="tutupkira">${t("Tutup", "Close")}</button></div>`;
}
function halamanKira() {
  const list = [...(kew.kiraan || [])].sort((a, b) => a.jenis.localeCompare(b.jenis) || a.nama.localeCompare(b.nama));
  return `<div class="sempit"><h1>${t("Kalkulator Kos", "Costing Calculator")}</h1>
    <div class="pilih2"><button type="button" class="btn putih" data-m="baru" data-jenis="bunga">+ ${t("Bunga", "Flower")}</button><button type="button" class="btn putih" data-m="baru" data-jenis="bouquet">+ Bouquet</button></div>
    ${edKira ? editorKira() : ""}
    <h2>${t("Kiraan disimpan", "Saved costings")} (${list.length})</h2>
    ${list.map(k => { const r = jumlahKira(k, new Set([k.id])); return `<div class="kad"><b>${esc(k.nama)}</b> <span class="label">${k.jenis === "bunga" ? t("Bunga", "Flower") : "Bouquet"}</span>${r.hilang ? " ⚠️" : ""}
      <p>${t("Kos", "Cost")}: <b>${rm(r.kos)}</b> · ${t("Cadangan", "Suggested")}: ${rm(r.cadangan)}</p>
      <button type="button" class="ikon" data-m="editkira" data-id="${k.id}">✏️ Edit</button> <button type="button" class="ikon" data-m="salinkira" data-id="${k.id}">⧉ ${t("Duplikat", "Duplicate")}</button> <button type="button" class="ikon" data-m="padamkira" data-id="${k.id}">🗑️</button></div>`; }).join("") || `<p>${t("Belum ada kiraan.", "No costings yet.")}</p>`}</div>`;
}
const semulaKos = () => { const y = scrollY; papar(); scrollTo(0, y); };

document.addEventListener("click", e => {
  const b = e.target.closest("[data-m]");
  if (!b || !dibuka()) return;
  const { m, id, i, jenis } = b.dataset;
  const padam = senarai => { kew[senarai] = kew[senarai].filter(x => x.id !== id); kew.padam = { ...kew.padam, [id]: Date.now() }; simpanPeti(); };
  if (m === "editbahan") { bahanEdit = id; papar(); $("#bahanForm").scrollIntoView(); return; }
  if (m === "batalbahan") bahanEdit = null;
  if (m === "padambahan") { if (!confirm(t("Padam bahan ini? Kiraan yang menggunakannya akan ditanda ⚠️.", "Delete this material? Costings that use it will show ⚠️."))) return; padam("bahan"); }
  if (m === "baru") edKira = kiraBaru(jenis);
  if (m === "tutupkira") edKira = null;
  if (m === "editkira") { edKira = structuredClone(cariKiraan(id)); papar(); $("#editorKira").scrollIntoView(); return; }
  if (m === "salinkira") { const k = structuredClone(cariKiraan(id)); edKira = { ...k, id: null, nama: k.nama + t(" (salinan)", " (copy)"), kodProduk: "" }; papar(); $("#editorKira").scrollIntoView(); return; }
  if (m === "padamkira") { if (!confirm(t("Padam kiraan ini?", "Delete this costing?"))) return; padam("kiraan"); if (edKira?.id === id) edKira = null; }
  if (m === "koslain") edKira.baris.push({ t: "lain", nama: "", kos: 0 });
  if (m === "buangbaris") edKira.baris.splice(+i, 1);
  if (m === "simpankira") {
    if (!edKira.nama.trim() || !edKira.baris.length) return alert(t("Isi nama dan sekurang-kurangnya satu bahan.", "Enter a name and at least one material."));
    const rekod = { ...edKira, id: edKira.id || idBaru(), nama: edKira.nama.trim(), u: Date.now() };
    kew.kiraan = [...(kew.kiraan || []).filter(k => k.id !== rekod.id), rekod];
    const p = [...TETAPAN.produk, ...drafStok.data].find(p => p.kod.toLowerCase() === rekod.kodProduk.toLowerCase());
    if (p) {
      kew.kos[p.kod] = +jumlahKira(rekod, new Set([rekod.id])).kos.toFixed(2);
      kew.kosU = { ...kew.kosU, [p.kod]: Date.now() };
    }
    simpanPeti(); edKira = null;
  }
  semulaKos();
});
const ubahKira = e => {
  const el = e.target;
  if (!edKira) return;
  const n = () => Math.max(0, nombor(el.value) || 0);
  const k = el.dataset.kKira;
  if (k) edKira[k] = ["upah", "untung", "overhead", "utiliti"].includes(k) ? (el.value.trim() === "" ? "" : n()) : el.value;
  if (["upah", "untung"].includes(k)) edKira[k + "Penuh"] = true;
  if (el.dataset.b !== undefined) { const x = edKira.baris[el.dataset.b], j = el.dataset.kunci; x[j] = ["qty", "kos"].includes(j) ? n() : el.value; }
  if (k || el.dataset.b !== undefined) lukisJumlah();
};
document.addEventListener("input", e => {
  if (!dibuka()) return;
  if (e.target.id === "cariBhn") { cariBhn = e.target.value.trim(); lukisBahan(); }
  ubahKira(e);
});
document.addEventListener("change", e => {
  if (!dibuka()) return;
  const jenis = e.target.dataset.tambahKos;
  if (jenis && e.target.value) {
    const id = e.target.value;
    edKira.baris.push(jenis === "bahan" ? { t: "bahan", id, qty: 1, unit: cariBahan(id).unit } : { t: "bunga", id, qty: 1 });
    semulaKos();
  }
});
document.addEventListener("submit", e => {
  const f = e.target;
  if (!dibuka() || !["bahanForm", "bahanPantas"].includes(f.id)) return;
  const isi = bacaBahan(f);
  if (!isi) return;
  const lama = f.id === "bahanForm" ? cariBahan(bahanEdit) : null;
  const rekod = { ...lama, ...isi, id: lama?.id || idBaru(), u: Date.now() };
  kew.bahan = [...(kew.bahan || []).filter(b => b.id !== rekod.id), rekod];
  if (f.id === "bahanPantas" && edKira) edKira.baris.push({ t: "bahan", id: rekod.id, qty: 1, unit: rekod.unit });
  bahanEdit = null; simpanPeti(); semulaKos();
});

// Paparan terus kos seunit semasa admin menaip
document.addEventListener("input", e => {
  const f = e.target.form;
  if (!f || !["bahanForm", "bahanPantas"].includes(f.id)) return;
  let el = f.querySelector(".kosSeunit");
  if (!el) { el = document.createElement("p"); el.className = "jumlah kosSeunit"; f.elements.kuantiti.closest(".dua").after(el); }
  const h = nombor(f.elements.harga.value), p = nombor(f.elements.pos.value || 0), q = nombor(f.elements.kuantiti.value);
  el.textContent = h >= 0 && p >= 0 && q > 0 ? `${t("Kos seunit", "Cost per item")}: (${rm(h)} + ${rm(p)}) / ${q} = ${sen((h + p) / q)}` : "";
});

document.addEventListener("change", e => {
  if (!e.target.matches("[data-util-lalai]") || !dibuka()) return;
  const v = e.target.value.trim() === "" ? 0 : nombor(e.target.value);
  if (!(v >= 0)) return alert(t("Masukkan nombor sahaja.", "Numbers only."));
  kew.tetapan = { ...kew.tetapan, utiliti: v, u: Date.now() }; simpanPeti(); semulaKos();
});
