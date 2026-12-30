// Media library, gambar produk/kategori, blok muka depan. Disimpan dalam data kedai (data.js / Terbitkan).
const KAT_KUNCI = []; // semua nama kategori boleh diubah; borang Custom ikut TETAPAN.katCustom // dipakai oleh borang Custom
const sumberData = () => (dibuka() ? draf.data : TETAPAN);
const srcGambar = ref => !ref || !ref.startsWith("media:") ? ref || "" : (sumberData().media || []).find(m => "media:" + m.id === ref)?.url || "";
const semuaRujukan = d => [...d.produk.flatMap(p => [p.gambar, ...(p.tambahan || [])]), ...Object.values(d.katGambar || {}), d.utama?.banner, ...(d.blok || []).map(b => b.gambar)];
const gunaMedia = id => semuaRujukan(draf.data).filter(r => r === "media:" + id).length;
const simpanKedai = () => simpanDraf("fa_draf", draf);
const segarAdmin = () => { const y = scrollY; papar(); scrollTo(0, y); };
const pilihMedia = attr => (draf.data.media || []).length ? `<label>${t("Guna dari Media Library", "Use from Media Library")}<select ${attr}><option value="">${t("Pilih...", "Choose...")}</option>${draf.data.media.map(m => `<option value="media:${m.id}">${esc(m.nama)}</option>`).join("")}</select></label>` : "";
const imej = (ref, kelas = "banner") => srcGambar(ref) ? `<img class="${kelas}" src="${esc(srcGambar(ref))}" alt="" loading="lazy">` : "";

/* ---------- Paparan customer ---------- */
function galeri(p) {
  const lain = (p.tambahan || []).map(srcGambar).filter(Boolean);
  if (!lain.length) return gambar(p);
  return `<div id="galeriUtama">${gambar(p)}</div><div class="galeri"><button type="button" data-galeri="" aria-label="${t("Gambar utama", "Main photo")}">${gambar(p)}</button>${lain.map((u, i) => `<button type="button" data-galeri="${i}" aria-label="${t("Gambar", "Photo")} ${i + 2}"><img class="gambar" src="${esc(u)}" alt=""></button>`).join("")}</div>`;
}
const blokUtama = () => (TETAPAN.blok || []).filter(b => b.aktif !== false).map(b => {
  const tajuk = b[`tajuk_${bahasa}`] || b.tajuk_ms, teks = b[`teks_${bahasa}`] || b.teks_ms;
  return `<section class="kad">${imej(b.gambar)}${tajuk ? `<h2>${esc(tajuk)}</h2>` : ""}<p>${esc(teks || "").replace(/\n/g, "<br>")}</p></section>`;
}).join("");
const kadKategori = () => {
  const g = TETAPAN.katGambar || {}, ada = senaraiKategori().filter(k => srcGambar(g[k]));
  return ada.length ? `<div class="grid">${ada.map(k => `<a class="produk" href="#/c/${encodeURIComponent(k)}">${imej(g[k], "gambar")}<h3>${esc(tx(k))}</h3></a>`).join("")}</div>` : "";
};

/* ---------- Admin ---------- */
function galeriAdmin(p, i) {
  return `<p><b>${t("Gambar tambahan", "Extra photos")}</b></p><div class="galeri">${(p.tambahan || []).map((r, n) => `<div>${imej(r, "gambar")}<button type="button" class="ikon" data-c="buangtambahan" data-i="${i}" data-n="${n}" aria-label="${t("Buang", "Remove")}">✕</button></div>`).join("")}</div>
    <label>${t("Upload gambar tambahan (boleh pilih banyak)", "Upload extra photos (select several)")}<input type="file" accept="image/*" multiple data-tambahan="${i}"></label>
    ${pilihMedia(`data-media-produk="${i}"`)}${pilihMedia(`data-media-tambahan="${i}"`).replace(t("Guna dari Media Library", "Use from Media Library"), t("Tambah gambar dari Media Library", "Add a photo from Media Library"))}`;
}
function editorKategori() {
  const d = draf.data;
  return senaraiKategori(d).map(k => {
    const n = d.produk.filter(p => p.kat === k).length, kunci = KAT_KUNCI.includes(k), ref = d.katGambar?.[k];
    return `<details class="kad"><summary>${esc(k)} (${n})</summary>
      ${kunci ? `<p><small>${t("Nama kategori ini dikunci kerana digunakan oleh borang Custom.", "This name is locked because the Custom form uses it.")}</small></p>` : `<label>${t("Tukar nama", "Rename")}<input data-namakat="${esc(k)}" value="${esc(k)}"></label>`}
      ${imej(ref, "gambar kecil")}
      <label>${t("Gambar kategori", "Category image")}<input type="file" accept="image/*" data-gambarkat="${esc(k)}"></label>${pilihMedia(`data-media-kat="${esc(k)}"`)}
      ${ref ? `<button type="button" class="ikon" data-c="buanggambarkat" data-k2="${esc(k)}">${t("Buang gambar", "Remove image")}</button>` : ""}
      ${n ? `<p><small>${t("Untuk padam, pindahkan semua item ke kategori lain dahulu.", "To delete, move all items to another category first.")}</small></p>` : `<button type="button" class="ikon" data-padamkat="${esc(k)}">🗑️ ${t("Padam kategori", "Delete category")}</button>`}</details>`;
  }).join("");
}
function editorBlok() {
  const list = draf.data.blok || [];
  const medan = (b, k, label, panjang) => `<label>${label}${panjang ? `<textarea data-blok="${b.id}" data-kunci="${k}">${esc(b[k] || "")}</textarea>` : `<input data-blok="${b.id}" data-kunci="${k}" value="${esc(b[k] || "")}">`}</label>`;
  return `<h3>${t("Blok kandungan / promosi", "Content / promo blocks")}</h3>
    ${list.map((b, i) => `<details class="kad"><summary>${esc(b.tajuk_ms || `${t("Blok", "Block")} ${i + 1}`)}${b.aktif === false ? ` (${t("disembunyikan", "hidden")})` : ""}</summary>
      ${medan(b, "tajuk_ms", "Tajuk (BM)")}${medan(b, "teks_ms", "Teks (BM)", true)}${medan(b, "tajuk_en", "Heading (English)")}${medan(b, "teks_en", "Text (English)", true)}
      ${imej(b.gambar, "gambar kecil")}<label>${t("Gambar", "Image")}<input type="file" accept="image/*" data-gambarblok="${b.id}"></label>${pilihMedia(`data-media-blok="${b.id}"`)}
      <button type="button" class="ikon" data-c="sorok" data-id="${b.id}">${b.aktif === false ? t("Tunjuk", "Show") : t("Sembunyi", "Hide")}</button>
      ${i ? `<button type="button" class="ikon" data-c="naik" data-id="${b.id}">↑ ${t("Naik", "Move up")}</button>` : ""}
      <button type="button" class="ikon" data-c="padamblok" data-id="${b.id}">🗑️</button></details>`).join("")}
    <button type="button" class="btn putih penuh" data-c="blokbaru">+ ${t("Tambah blok", "Add block")}</button>`;
}
function halamanMedia() {
  const list = draf.data.media || [];
  return `${barTerbit()}<div class="sempit"><h1>Media Library</h1>
    <div class="kad"><label>${t("Upload gambar (boleh pilih banyak)", "Upload images (select several)")}<input type="file" accept="image/*" multiple id="mediaBaru"></label>
      <p><small>${t("Upload sedikit demi sedikit, kemudian tekan Terbitkan.", "Upload a few at a time, then publish.")}</small></p></div>
    <div class="grid">${list.map(m => `<div class="kad"><img class="gambar" src="${esc(m.url)}" alt="${esc(m.nama)}">
      <label>${t("Nama", "Name")}<input data-namamedia="${m.id}" value="${esc(m.nama)}"></label><small>${t("Digunakan", "Used")}: ${gunaMedia(m.id)}</small>
      <label>${t("Ganti", "Replace")}<input type="file" accept="image/*" data-gantimedia="${m.id}"></label>
      <button type="button" class="ikon" data-c="padammedia" data-id="${m.id}">🗑️ ${t("Padam", "Delete")}</button></div>`).join("")}</div></div>`;
}

document.addEventListener("click", e => {
  const g = e.target.closest("[data-galeri]");
  if (g) { $("#galeriUtama").innerHTML = g.innerHTML; return; }
  const b = e.target.closest("[data-c]");
  if (!b || !dibuka()) return;
  const { c, id, i, n, k2 } = b.dataset, d = draf.data;
  if (c === "buangtambahan") { d.produk[i].tambahan.splice(+n, 1); simpanKedai(); return lukisItemAdmin(); }
  if (c === "buanggambarkat") delete d.katGambar[k2];
  if (c === "blokbaru") d.blok = [...(d.blok || []), { id: idBaru(), aktif: true }];
  if (c === "sorok") { const x = d.blok.find(x => x.id === id); x.aktif = x.aktif === false; }
  if (c === "naik") { const x = d.blok.findIndex(x => x.id === id); [d.blok[x - 1], d.blok[x]] = [d.blok[x], d.blok[x - 1]]; }
  if (c === "padamblok") { if (!confirm(t("Padam blok ini?", "Delete this block?"))) return; d.blok = d.blok.filter(x => x.id !== id); }
  if (c === "padammedia") {
    if (gunaMedia(id)) return alert(t("Gambar ini masih digunakan. Tukar dahulu di produk, kategori atau muka depan.", "This image is still in use. Change it on the product, category or homepage first."));
    if (!confirm(t("Padam gambar ini?", "Delete this image?"))) return;
    d.media = d.media.filter(x => x.id !== id);
  }
  simpanKedai(); segarAdmin();
});
document.addEventListener("input", e => {
  const el = e.target;
  if (!dibuka()) return;
  if (el.dataset.blok) { draf.data.blok.find(b => b.id === el.dataset.blok)[el.dataset.kunci] = el.value; simpanKedai(); }
});
document.addEventListener("change", async e => {
  const el = e.target, s = el.dataset, d = draf.data;
  if (!dibuka()) return;
  if (s.namamedia) { d.media.find(m => m.id === s.namamedia).nama = el.value.trim() || "Gambar"; return simpanKedai(); }
  if (s.namakat !== undefined) {
    const lama = s.namakat, baru = el.value.trim().replace(/\s+/g, " ");
    if (!baru || baru === lama) return segarAdmin();
    const ada = samaKat(baru, d);
    if (ada && ada !== lama) { alert(t("Kategori ini sudah ada.", "This category already exists.")); return segarAdmin(); }
    d.kategori = [...new Set(senaraiKategori(d).map(k => k === lama ? baru : k))];
    d.produk.forEach(p => { if (p.kat === lama) p.kat = baru; });
    if (d.katGambar?.[lama]) { d.katGambar[baru] = d.katGambar[lama]; delete d.katGambar[lama]; }
    simpanKedai(); return segarAdmin();
  }
  const pilih = el.tagName === "SELECT" ? el.value : "";
  if (s.mediaProduk !== undefined && pilih) { d.produk[s.mediaProduk].gambar = pilih; simpanKedai(); return lukisItemAdmin(); }
  if (s.mediaTambahan !== undefined && pilih) { const p = d.produk[s.mediaTambahan]; p.tambahan = [...(p.tambahan || []), pilih]; simpanKedai(); return lukisItemAdmin(); }
  if (s.mediaKat !== undefined && pilih) { d.katGambar = { ...d.katGambar, [s.mediaKat]: pilih }; simpanKedai(); return segarAdmin(); }
  if (s.mediaBlok !== undefined && pilih) { d.blok.find(b => b.id === s.mediaBlok).gambar = pilih; simpanKedai(); return segarAdmin(); }
  if (el.type !== "file" || !el.files.length) return;
  const fail = [...el.files];
  let url;
  try { url = await Promise.all(fail.map(f => kecilkan(f, 700))); } catch { return tidakBoleh(); }
  if (!dibuka()) return;
  const sebelum = JSON.stringify(d);
  if (el.id === "mediaBaru") d.media = [...(d.media || []), ...url.map((u, i) => ({ id: idBaru(), url: u, nama: fail[i].name.replace(/\.\w+$/, "").slice(0, 40) }))];
  else if (s.gantimedia) d.media.find(m => m.id === s.gantimedia).url = url[0];
  else if (s.tambahan !== undefined) { const p = d.produk[s.tambahan]; p.tambahan = [...(p.tambahan || []), ...url]; }
  else if (s.gambarkat !== undefined) d.katGambar = { ...d.katGambar, [s.gambarkat]: url[0] };
  else if (s.gambarblok) d.blok.find(b => b.id === s.gambarblok).gambar = url[0];
  else return;
  if (!simpanKedai()) draf.data = JSON.parse(sebelum);
  if (s.tambahan !== undefined) lukisItemAdmin(); else segarAdmin();
});
