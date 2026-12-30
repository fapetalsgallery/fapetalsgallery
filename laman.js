// Ready stock, pre-order, custom order, reviews, FAQ, terma dan bahagian admin berkaitan.
const stokAsal = typeof STOK === "undefined" ? [] : STOK;
const kandunganAsal = typeof KANDUNGAN === "undefined" ? { ulasan: [], faq_ms: "", faq_en: "", terma_ms: "", terma_en: "" } : KANDUNGAN;
const drafStok = drafBaru("fa_drafstok", stokAsal);
const drafKand = drafBaru("fa_drafkandungan", kandunganAsal);
const bintang = n => "★".repeat(n) + "☆".repeat(5 - n);
const kadStok = p => `<a class="produk" href="#/p/${encodeURIComponent(p.kod)}">${gambar(p)}<h3>${esc(p.nama)}</h3><p>${rm(p.harga)} <span class="label">${p.stok > 0 ? "Ready stock" : t("Habis", "Sold out")}</span></p></a>`;
const senaraiStok = list => (list = list.filter(nampak)).length ? `<div class="grid">${list.map(kadStok).join("")}</div>`
  : `<p class="kad">${t("Tiada ready stock buat masa ini. Sila lihat Pre-order.", "No ready stock right now. Please see Pre-order.")}</p>`;
const kadUlasan = u => `<div class="kad"><div class="bintang" aria-label="${u.bintang}/5">${bintang(u.bintang)}</div>${u.teks ? `<p>${esc(u.teks)}</p>` : ""}${u.foto ? `<img class="foto-ulasan" src="${esc(u.foto)}" alt="${t("Gambar ulasan", "Review photo")}" loading="lazy">` : ""}${(u.lain || []).map(r => `<img class="foto-ulasan" src="${esc(r)}" alt="${t("Gambar ulasan", "Review photo")}" loading="lazy">`).join("")}<small>${esc(u.nama)}</small></div>`;

function readyStock() {
  return `<h1>Ready Stock</h1><p>${t("Bouquet yang sudah siap. Stok disahkan oleh kedai melalui WhatsApp.", "Bouquets already made. The shop confirms stock on WhatsApp.")}</p>${senaraiStok(stokAsal)}`;
}
function preorder() {
  return `<h1>Pre-order</h1><p>${t("Dibuat selepas anda menempah. Pilih kategori.", "Made after you book. Choose a category.")}</p>${kadKategori()}
    <div class="pilihan">${senaraiKategori().map(k => `<a class="ikon" href="#/c/${encodeURIComponent(k)}">${esc(tx(k))}</a>`).join("")}</div>
    ${senaraiKategori().map(k => `<h2>${esc(tx(k))}</h2>${itemKat(k).length ? `<div class="grid">${itemKat(k).slice(0, 4).map(kad).join("")}</div>
      <p><a href="#/c/${encodeURIComponent(k)}">${t("Lihat semua", "View all")} →</a></p>` : kategoriKosong(k)}`).join("")}`;
}
function ulasanHalaman() {
  const list = kandunganAsal.ulasan;
  return `<div class="sempit"><h1>${t("Ulasan", "Reviews")}</h1>
    ${list.map(kadUlasan).join("") || `<p class="kad">${t("Belum ada ulasan. Jadilah yang pertama!", "No reviews yet. Be the first!")}</p>`}
    <a class="btn wa penuh" href="${esc(waUrl(t("Hai FA Petals Gallery! Ini ulasan saya (bintang 1-5, nama dan komen):", "Hi FA Petals Gallery! Here is my review (1-5 stars, name and comment):")))}">${t("Hantar ulasan via WhatsApp", "Send a review on WhatsApp")}</a></div>`;
}
function teksHalaman(jenis, tajuk) {
  const teks = kandunganAsal[`${jenis}_${bahasa}`] || kandunganAsal[`${jenis}_ms`] || "";
  return `<div class="sempit"><h1>${tajuk}</h1>${teks.split(/\n\s*\n/).filter(x => x.trim()).map(blok => {
    const [kepala, ...isi] = blok.trim().split("\n");
    return jenis === "faq" ? `<details class="kad"><summary><b>${esc(kepala)}</b></summary><p>${esc(isi.join("\n")).replace(/\n/g, "<br>")}</p></details>`
      : `<div class="kad"><h3>${esc(kepala)}</h3><p>${esc(isi.join("\n")).replace(/\n/g, "<br>")}</p></div>`;
  }).join("")}</div>`;
}

/* ---------- Custom order (4 langkah) ---------- */
const itemKat = k => TETAPAN.produk.filter(p => p.kat === k && nampak(p));
const pilihKuantiti = (tajuk, list) => `<details class="kad"><summary><b>${tajuk}</b></summary><div class="grid">${list.map(p => `<label class="pilih-item">${gambar(p)}<span>${esc(tx(p.nama))}<br>${rm(p.harga)}</span><input name="q_${esc(p.kod)}" type="number" min="0" max="99" inputmode="numeric" placeholder="0"></label>`).join("")}</div></details>`;

function custom() {
  return `<div class="sempit"><h1>Custom Order</h1>
  <form id="custom" novalidate>
    <h2>1. ${t("Pilih", "Choose")}</h2>
    <label>${t("Kod design daripada katalog (jika ada)", "Design code from the catalogue (if any)")}<input name="design" placeholder="M7" autocapitalize="characters"></label>
    <p>${t("Atau bina bouquet sendiri:", "Or build your own bouquet:")}</p>
    ${pilihKuantiti(t("Bunga", "Flowers"), itemKat(TETAPAN.katCustom?.["Bunga Per Tangkai"] || "Bunga Per Tangkai"))}
    ${pilihKuantiti(t("Daun", "Leaves"), itemKat(TETAPAN.katCustom?.["Daun"] || "Daun"))}
    ${pilihKuantiti("Wrapping", itemKat(TETAPAN.katCustom?.["Gaya Wrapping"] || "Gaya Wrapping"))}
    ${pilihKuantiti("Add On", itemKat(TETAPAN.katCustom?.["Add On"] || "Add On"))}
    <details class="kad"><summary><b>${t("Warna", "Colours")}</b></summary>
      <img src="warna.jpg" alt="${t("Carta warna 01 hingga 25", "Colour chart 01 to 25")}" class="carta">
      <div class="pilihan">${Array.from({ length: 25 }, (_, i) => String(i + 1).padStart(2, "0")).map(n => `<label><input type="checkbox" name="warna" value="${n}">${n}</label>`).join("")}</div></details>
    <label>${t("Reben / ucapan", "Ribbon / message")}<input name="reben"></label>
    <label>${t("Bajet (RM)", "Budget (RM)")}<input name="bajet" inputmode="decimal"></label>
    <label>${t("Nota", "Notes")}<textarea name="nota"></textarea></label>
    <p class="jumlah besar"><span>${t("Anggaran item dipilih", "Estimate of chosen items")}</span><span id="anggaran">RM 0.00</span></p>
    <p><small>${t("Harga sebenar mengikut hasil siap.", "The final price depends on the finished product.")}</small></p>

    <h2>2. ${t("Pilih tarikh & isi maklumat", "Pick a date & your details")}</h2>
    ${kotakKalendar("pilih")}
    ${medanForm("nama", t("Nama", "Name"), 'autocomplete="name"')}
    ${medanForm("telefon", t("No. telefon", "Phone number"), 'type="tel"')}
    <div class="pilih2"><label><input type="radio" name="cara" value="pickup" checked>📍 Self-pickup</label><label><input type="radio" name="cara" value="pos">📦 ${t("Pos", "Ship")}</label></div>
    <div id="alamatCustom" hidden>
      <label>${t("Alamat penuh", "Full address")}<textarea name="alamat"></textarea></label>
      <div class="dua">${medanForm("poskod", t("Poskod", "Postcode"), 'inputmode="numeric" maxlength="5"')}
      <label>${t("Negeri", "State")}<select name="negeri"><option value="">${t("Pilih", "Choose")}</option>${TETAPAN.negeri.filter(n => n.buka).map(n => `<option>${esc(n.nama)}</option>`).join("")}</select></label></div>
    </div>

    <h2>3. ${t("Bayar deposit", "Pay the deposit")}</h2>
    <p class="nota">${t("Jangan bayar dahulu. Kedai akan sahkan harga, jumlah deposit dan maklumat DuitNow QR / Maybank melalui WhatsApp.", "Do not pay yet. The shop will confirm the price, deposit amount and DuitNow QR / Maybank details on WhatsApp.")}</p>

    <h2>4. ${t("Hantar ke WhatsApp", "Send on WhatsApp")}</h2>
    <p>${t("Hantar pesanan anda. Selepas bayar, lampirkan resit dalam chat yang sama.", "Send your order. After paying, attach the receipt in the same chat.")}</p>
    <p class="ralat" id="ralatCustom" role="alert"></p>
    <button class="btn penuh">${t("Sediakan pesanan", "Prepare my order")}</button>
  </form></div>`;
}
const dipilihCustom = f => TETAPAN.produk.map(p => ({ p, qty: Math.floor(Number(f.elements["q_" + p.kod]?.value)) })).filter(x => x.qty > 0);
function lukisCustom() {
  const f = $("#custom");
  if (!f) return;
  $("#alamatCustom").hidden = f.cara.value !== "pos";
  $("#anggaran").textContent = rm(dipilihCustom(f).reduce((s, x) => s + x.p.harga * x.qty, 0));
}
function hantarCustom(f) {
  const v = Object.fromEntries(new FormData(f)), pos = v.cara === "pos";
  const pilih = dipilihCustom(f), warna = new FormData(f).getAll("warna").join(", ");
  let ralat = "";
  if (!v.design.trim() && !pilih.length && !v.nota.trim()) ralat = t("Pilih design, item atau tulis nota.", "Choose a design or items, or write a note.");
  else if (!tarikhKosong(v.tarikh)) ralat = t("Pilih tarikh yang masih kosong.", "Choose an available date.");
  else if (!v.nama.trim() || !/^01\d{8,9}$/.test(v.telefon.replace(/[\s-]/g, ""))) ralat = t("Isi nama dan nombor telefon yang sah.", "Enter your name and a valid phone number.");
  else if (pos && (!v.alamat.trim() || !/^\d{5}$/.test(v.poskod) || !v.negeri)) ralat = t("Lengkapkan alamat, poskod dan negeri.", "Complete the address, postcode and state.");
  else if (pos && /^(87|88|89|90|91|93|94|95|96|97|98)/.test(v.poskod)) ralat = t("Maaf, Sabah, Sarawak dan Labuan tidak diliputi.", "Sorry, we do not ship to Sabah, Sarawak or Labuan.");
  $("#ralatCustom").textContent = ralat;
  if (ralat) return;
  const id = "FA-" + Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "X");
  const teks = [
    t("Hai FA Petals Gallery! Ini custom order saya:", "Hi FA Petals Gallery! Here is my custom order:"),
    `${t("No. pesanan", "Order no.")}: ${id}`,
    v.design.trim() && `Design: ${v.design.trim()}`,
    ...pilih.map(x => `- [${x.p.kod}] ${tx(x.p.nama)} x ${x.qty} = ${rm(x.p.harga * x.qty)}`),
    pilih.length && `${t("Anggaran", "Estimate")}: ${rm(pilih.reduce((s, x) => s + x.p.harga * x.qty, 0))}`,
    warna && `${t("Warna", "Colours")}: ${warna}`,
    v.reben.trim() && `${t("Reben / ucapan", "Ribbon / message")}: ${v.reben.trim()}`,
    v.bajet.trim() && `${t("Bajet", "Budget")}: RM ${v.bajet.trim()}`,
    v.nota.trim() && `${t("Nota", "Notes")}: ${v.nota.trim()}`,
    `${t("Tarikh", "Date")}: ${v.tarikh}`,
    `${t("Nama", "Name")}: ${v.nama.trim()} (${v.telefon})`,
    `${t("Cara", "Method")}: ${pos ? t("Pos", "Postage") : "Self-pickup"}`,
    pos && `${t("Alamat", "Address")}: ${v.alamat.trim()}, ${v.poskod} ${v.negeri}`
  ].filter(Boolean).join("\n");
  simpan("fa_pesanan", [{ id, teks, pos }, ...baca("fa_pesanan", [])].slice(0, 10));
  location.hash = "#/order/" + id;
}

/* ---------- Admin: ready stock, ulasan, FAQ, terma ---------- */
function adminLaman() {
  const k = drafKand.data;
  const kotak = (kunci, label) => `<label>${label}<textarea data-teks="${kunci}" rows="8">${esc(k[kunci])}</textarea></label>`;
  return `<h2>Ready stock bouquet</h2>
    <form id="stokBaru" class="kad">
      <label>${t("Gambar", "Photo")}<input type="file" name="foto" accept="image/*"></label>
      ${medanForm("nama", t("Nama", "Name"))}
      <div class="dua">${medanForm("harga", t("Harga (RM)", "Price (RM)"), 'inputmode="decimal"')}${medanForm("stok", t("Bilangan stok", "Stock quantity"), 'inputmode="numeric" value="1"')}</div>
      ${medanForm("info", t("Penerangan", "Description"))}
      <label><input type="checkbox" name="pos">${t("Boleh dipos", "Can be posted")}</label>
      <button class="btn penuh">+ ${t("Tambah ready stock", "Add ready stock")}</button>
    </form>
    ${drafStok.data.map((p, i) => `<div class="item">${gambar(p)}<div><b>${esc(p.nama)}</b><br>${esc(p.kod)} · ${rm(p.harga)}<label>${t("Stok", "Stock")}<input data-stok="${i}" inputmode="numeric" value="${p.stok}"></label></div><button type="button" class="ikon" data-l="padamstok" data-i="${i}" aria-label="${t("Padam", "Delete")}">🗑️</button></div>`).join("")}
    <button class="btn penuh" type="button" data-l="muatstok">${t("Muat turun", "Download")} stok.js</button>

    <h2 id="ulasanAdmin">${t("Ulasan pelanggan", "Customer reviews")}</h2>
    <button class="btn putih penuh" type="button" data-l="muatkandungan">${t("Muat turun", "Download")} kandungan.js</button>
    <form id="ulasanBaru" class="kad">
      <p class="nota">${t("Masukkan ulasan sebenar sahaja, dengan izin pelanggan.", "Add real reviews only, with the customer's permission.")}</p>
      ${medanForm("nama", t("Nama pelanggan", "Customer name"))}
      <label>${t("Bintang", "Stars")}<select name="bintang">${[5, 4, 3, 2, 1].map(n => `<option>${n}</option>`).join("")}</select></label>
      <label>${t("Ulasan", "Review")}<textarea name="teks"></textarea></label>
      <label>${t("Gambar / screenshot ulasan (pilihan)", "Review photo / screenshot (optional)")}<input type="file" name="foto" accept="image/*"></label>
      <p><small>${t("Tutup nombor telefon dan maklumat peribadi sebelum upload.", "Hide phone numbers and personal details before uploading.")}</small></p>
      <button class="btn penuh">+ ${t("Tambah ulasan", "Add review")}</button>
    </form>
    ${k.ulasan.map((u, i) => `${kadUlasan(u)}<p><button type="button" class="ikon" data-l="padamulasan" data-i="${i}">${t("Padam ulasan di atas", "Delete the review above")}</button></p>`).join("")}

    <h2>FAQ & ${t("Terma", "Terms")}</h2>
    <p><small>${t("Satu baris kosong memisahkan setiap bahagian. Baris pertama ialah tajuk.", "A blank line separates sections. The first line is the heading.")}</small></p>
    ${kotak("faq_ms", "FAQ (BM)")}${kotak("faq_en", "FAQ (English)")}${kotak("terma_ms", "Terma (BM)")}${kotak("terma_en", "Terms (English)")}
    <button class="btn penuh" type="button" data-l="muatkandungan">${t("Muat turun", "Download")} kandungan.js</button>`;
}

document.addEventListener("submit", async e => {
  const f = e.target;
  if (f.id === "custom") return hantarCustom(f);
  if (f.id !== "stokBaru" && f.id !== "ulasanBaru") return;
  const v = Object.fromEntries(new FormData(f));
  if (f.id === "ulasanBaru") {
    if (!v.nama.trim() || (!v.teks.trim() && !v.foto.size)) return alert(t("Isi nama, dan ulasan atau gambar.", "Enter a name, and a review or photo."));
    let gbr = "";
    if (v.foto.size) { try { gbr = await kecilkan(v.foto, 700); } catch { return tidakBoleh(); } }
    drafKand.data.ulasan.unshift({ nama: v.nama.trim(), bintang: Number(v.bintang), teks: v.teks.trim(), foto: gbr });
    if (!simpanDraf("fa_drafkandungan", drafKand)) return drafKand.data.ulasan.shift();
    semulaAdmin();
    return alert(t("Ulasan ditambah ke draf. Muat turun kandungan.js dan upload ke GitHub.", "Review added to draft. Download kandungan.js and upload it to GitHub."));
  }
  const harga = v.harga.trim() ? nombor(v.harga) : 0, stok = v.stok.trim() ? Number(v.stok) : 0;
  if (!(harga >= 0) || !Number.isInteger(stok) || stok < 0) return alert(t("Harga dan stok mesti nombor.", "Price and stock must be numbers."));
  const kod = (v.kod || "").trim() || "RS-" + Date.now().toString(36).slice(-5).toUpperCase();
  if ([...drafStok.data, ...draf.data.produk].some(p => p.kod.toLowerCase() === kod.toLowerCase())) return alert(t("Kod ini sudah digunakan.", "This code is already used."));
  let foto = "";
  if (v.foto.size) { try { foto = await kecilkan(v.foto, 600); } catch { return tidakBoleh(); } }
  // Tanpa harga, item disembunyikan supaya customer tidak nampak RM 0.00
  drafStok.data.unshift({ kod, nama: v.nama.trim() || kod, kat: "Ready Stock", harga, stok, info: v.info.trim(), img: -1, gambar: foto, pos: !!v.pos, sorok: !!v.sorok || !v.harga.trim() });
  if (!simpanDraf("fa_drafstok", drafStok)) return;
  semulaAdmin();
  alert(t("Ditambah ke draf. Muat turun stok.js dan upload ke GitHub.", "Added to draft. Download stok.js and upload it to GitHub."));
});

document.addEventListener("click", e => {
  const b = e.target.closest("[data-l]");
  if (!b) return;
  const { l, i } = b.dataset;
  if (l === "padamstok" && confirm(t("Padam ready stock ini?", "Delete this item?"))) { drafStok.data.splice(+i, 1); simpanDraf("fa_drafstok", drafStok); semulaAdmin(); }
  if (l === "padamulasan" && confirm(t("Padam ulasan ini?", "Delete this review?"))) { drafKand.data.ulasan.splice(+i, 1); simpanDraf("fa_drafkandungan", drafKand); semulaAdmin(); }
  if (l === "muatstok") muatTurun("stok.js", `// Ready stock bouquet\nconst STOK = ${JSON.stringify(drafStok.data)};\n`);
  if (l === "muatkandungan") muatTurun("kandungan.js", `// Ulasan, FAQ dan terma\nconst KANDUNGAN = ${JSON.stringify(drafKand.data, null, 1)};\n`);
});

document.addEventListener("input", e => {
  if (e.target.closest("#custom")) lukisCustom();
  if (e.target.dataset.teks) { drafKand.data[e.target.dataset.teks] = e.target.value; simpanDraf("fa_drafkandungan", drafKand); }
});
document.addEventListener("change", e => {
  const i = e.target.dataset.stok;
  if (i === undefined) return;
  const n = Number(e.target.value);
  if (!e.target.value.trim() || !Number.isInteger(n) || n < 0) { alert(t("Masukkan nombor sahaja.", "Numbers only.")); return semulaAdmin(); }
  drafStok.data[i].stok = n; simpanDraf("fa_drafstok", drafStok);
});
