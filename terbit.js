// Terbitkan perubahan terus ke website (tanpa GitHub), editor muka depan dan ringkasan.
const bahagianLaman = () => ({
  data: draf.data, stok: drafStok.data, kandungan: drafKand.data, jadual: drafJadual.data, jejak: drafJejak.data
});
async function terbitkan() {
  if (!syncCfg || !akaunSync.refresh) return alert(t("Sambungkan Sync dahulu (menu Sync).", "Connect Sync first (Sync menu)."));
  const tombol = $("#tombolTerbit");
  tombol.disabled = true; tombol.textContent = t("Sedang terbit...", "Publishing...");
  try {
    const tk = await token();
    const awan = await api("/rest/v1/laman?select=kunci,dikemas", {}, tk);
    const lain = awan.some(a => (lamanDimuat[a.kunci] || "") !== a.dikemas);
    if (lain && !confirm(t("Website sudah dikemas kini dari peranti lain sejak anda buka. Teruskan dan ganti?", "The website was updated from another device since you opened it. Overwrite?"))) return;
    const masa = new Date().toISOString(), isi = JSON.parse(JSON.stringify(bahagianLaman()));
    const hasil = await api("/rest/v1/laman?on_conflict=kunci", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(Object.entries(isi).map(([kunci, v]) => ({ kunci, isi: v, dikemas: masa }))) }, tk);
    hasil.forEach(h => { lamanDimuat[h.kunci] = h.dikemas; });
    gunaLaman(isi);
    // draf kini sama dengan versi live
    draf.asal = cap(JSON.stringify(TETAPAN)); drafStok.asal = cap(JSON.stringify(stokAsal)); drafKand.asal = cap(JSON.stringify(kandunganAsal));
    drafJejak.asal = JSON.stringify(statusTracking); drafJadual.asal = JSON.stringify(jadualAsal);
    ["fa_draf", "fa_drafstok", "fa_drafkandungan", "fa_drafjejak", "fa_drafjadual"].forEach(k => localStorage.removeItem(k));
    alert(t("Siap. Perubahan sudah live.", "Done. Your changes are live."));
    papar();
  } catch (e) {
    alert(`${t("Gagal terbit", "Publish failed")}: ${e.message}`);
  } finally {
    const b = $("#tombolTerbit");
    if (b) { b.disabled = false; b.textContent = `🚀 ${t("Terbitkan ke website", "Publish to website")}`; }
  }
}
const barTerbit = () => `<div class="sempit"><button type="button" class="btn penuh" id="tombolTerbit" data-terbit>🚀 ${t("Terbitkan ke website", "Publish to website")}</button></div>`;

function ringkasanAdmin() {
  const kad = (n, label, h) => `<a class="kad stat" href="${h}"><b>${n}</b><br><small>${label}</small></a>`;
  const aktiviti = [
    ...kew.jualan.map(x => [x.u, `${t("Pesanan", "Order")}: ${x.nama}`]), ...(kew.bahan || []).map(x => [x.u, `${t("Bahan", "Material")}: ${x.nama}`]),
    ...(kew.kiraan || []).map(x => [x.u, `${t("Kiraan", "Costing")}: ${x.nama}`]), ...kew.belian.map(x => [x.u, `${t("Belian", "Purchase")}: ${x.nama}`])
  ].filter(x => x[0] > 1e6).sort((a, b) => b[0] - a[0]).slice(0, 5);
  const r = ringkasBulan(isoTarikh(new Date()).slice(0, 7));
  return `<div class="grid stat-grid">${kad(draf.data.produk.length, t("Produk", "Products"), "#admin")}${kad(senaraiKategori(draf.data).length, t("Kategori", "Categories"), "#admin")}
      ${kad((kew.bahan || []).length, t("Bahan mentah", "Raw materials"), "#admin-bahan")}${kad((kew.kiraan || []).length, t("Kiraan kos", "Costings"), "#admin-kos")}
      ${kad(rm(r.sales), t("Sales bulan ini", "Sales this month"), "#admin-kewangan")}${kad(duit(r.bersih), t("Untung/rugi bulan ini", "Profit this month"), "#admin-kewangan")}</div>
    <div class="kad"><b>${t("Aktiviti terkini", "Recent activity")}</b>${aktiviti.map(a => `<p><small>${new Date(a[0]).toLocaleDateString("en-GB")} · ${esc(a[1])}</small></p>`).join("") || `<p><small>-</small></p>`}</div>`;
}
const MEDAN_UTAMA = [["tajuk_ms", "Tajuk (BM)"], ["tajuk_en", "Heading (English)"], ["teks_ms", "Penerangan (BM)"], ["teks_en", "Description (English)"], ["pengumuman_ms", "Pengumuman / promosi (BM)"], ["pengumuman_en", "Announcement / promo (English)"]];
const kotakImport = () => `<div class="kad"><label>📥 ${t("Import data lama (fail peribadi)", "Import old data (private file)")}<input type="file" id="importData" accept=".json,application/json"></label>
  <p><small>${t("Pesanan, belian, bahan dan kiraan kos ditambah tanpa memadam data sedia ada. Jangan upload fail ini ke GitHub.", "Orders, purchases, materials and costings are added without deleting existing data. Do not upload this file to GitHub.")}</small></p></div>`;
document.addEventListener("change", e => {
  if (!dibuka() || e.target.id !== "importData" || !e.target.files[0]) return;
  e.target.files[0].text().then(isi => {
    let d; try { d = JSON.parse(isi); } catch {}
    if (d?.jenisFail !== "fapg-import" || !sahData(d.kew)) return alert(t("Fail import tidak sah.", "Invalid import file."));
    if (!dibuka()) return;
    const k = d.kew;
    if (!confirm(t(`Import ${k.jualan.length} pesanan, ${k.belian.length} belian, ${k.bahan.length} bahan, ${k.kiraan.length} kiraan?`, `Import ${k.jualan.length} orders, ${k.belian.length} purchases, ${k.bahan.length} materials, ${k.kiraan.length} costings?`))) return;
    kew = gabung(kew, k); simpanPeti(); semulaAdmin();
    alert(t("Import siap.", "Import complete."));
  });
});
function editorUtama() {
  const u = draf.data.utama || {};
  return `<h2>${t("Muka depan", "Homepage")}</h2><div class="kad">
    ${MEDAN_UTAMA.map(([k, label]) => `<label>${label}<input data-utama="${k}" value="${esc(u[k] || "")}"></label>`).join("")}
    <p><small>${t("Kosongkan untuk guna teks asal.", "Leave blank to use the default text.")}</small></p>
    ${u.banner ? `${imej(u.banner)}<button type="button" class="ikon" data-buangbanner>${t("Buang banner", "Remove banner")}</button>` : ""}
    <label>${t("Gambar banner", "Banner image")}<input type="file" accept="image/*" id="banner"></label>${pilihMedia("data-media-banner")}</div>${editorBlok()}`;
}
const ubahUtama = (k, v) => { draf.data.utama = { ...draf.data.utama, [k]: v }; return simpanDraf("fa_draf", draf); };
document.addEventListener("click", e => {
  if (!dibuka()) return;
  if (e.target.closest("[data-terbit]")) terbitkan();
  if (e.target.closest("[data-buangbanner]")) { ubahUtama("banner", ""); semulaAdmin(); }
});
document.addEventListener("input", e => { if (dibuka() && e.target.dataset.utama) ubahUtama(e.target.dataset.utama, e.target.value); });
document.addEventListener("change", e => {
  if (!dibuka()) return;
  if (e.target.dataset.mediaBanner !== undefined && e.target.value) { ubahUtama("banner", e.target.value); return semulaAdmin(); }
  if (e.target.id !== "banner" || !e.target.files[0]) return;
  kecilkan(e.target.files[0], 1000).then(url => { ubahUtama("banner", url); semulaAdmin(); }, tidakBoleh);
});
