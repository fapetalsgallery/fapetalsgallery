// Data produk dan delivery: data.js. Status pos: tracking.js.
const WA = "60176450729";
const $ = s => document.querySelector(s);
const rm = n => "RM " + Number(n).toFixed(2);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const baca = (k, asal) => { try { return JSON.parse(localStorage.getItem(k)) || asal; } catch { return asal; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const waUrl = teks => `https://wa.me/${WA}?text=${encodeURIComponent(teks)}`;
const statusTracking = typeof TRACKING === "undefined" ? [] : TRACKING;

/* ---------- Dua bahasa ---------- */
let bahasa = baca("fa_bahasa", "ms");
const t = (ms, en) => bahasa === "ms" ? ms : en;

// Terjemahan teks daripada data.js. Teks yang tiada di sini dipaparkan seperti asal.
const EN = {
  "Bunga Per Tangkai": "Single Stems", "Daun": "Leaves", "Gaya Wrapping": "Wrapping Styles",
  "Harga bunga & wrapping. Percuma wish card.": "Price includes flowers & wrapping. Free wish card.",
  "Harga untuk 1 tangkai bunga sahaja.": "Price is for 1 flower stem only.",
  "Harga untuk 1 tangkai daun sahaja.": "Price is for 1 leaf stem only.",
  "Harga untuk wrapping sahaja.": "Price is for wrapping only.",
  "Tidak termasuk duit & upah lipat duit.": "Money and money-folding fee not included.",
  "Upah sekeping. Tidak termasuk duit.": "Folding fee per note. Money not included.",
  "Harga sekeping.": "Price per piece.", "Item tambahan.": "Add-on item.",
  "Patung kecil untuk ditambah pada bouquet.": "Mini figurine to add to a bouquet.",
  "Harga seperti gambar.": "Price as pictured.", "Harga bunga & wrapping.": "Price includes flowers & wrapping.",
  "Harga seperti gambar. Percuma wish card.": "Price as pictured. Free wish card.",
  "Topi Graduasi A": "Graduation Cap A", "Topi Graduasi B": "Graduation Cap B",
  "Upah Lipat Duit A": "Money Folding Fee A", "Upah Lipat Duit B": "Money Folding Fee B",
  "Print Glossy Duit": "Glossy Printed Note", "Susu Kotak": "Box Milk", "Bunga Kering": "Dried Flowers", "Mee Segera": "Instant Noodles"
};
const tx = s => bahasa === "en" ? (EN[s] || s.replace("Bear Graduasi", "Graduation Bear").replace("Watak Lelaki Graduasi", "Graduate Boy").replace("Watak Hijab Graduasi", "Graduate Hijab Girl").replace("Watak Lelaki", "Boy Figurine").replace("Watak Hijab", "Hijab Girl Figurine").replace("depan sahaja", "front only").replace("keliling", "all round")) : s;

/* ---------- Data dan troli ---------- */
let troli = baca("fa_troli", {}); // { kod: kuantiti }
let catatan = baca("fa_catatan", "");
// Item "sorok" hanya untuk admin
const nampak = p => !p.sorok || location.hash.startsWith("#admin");
const cariItem = kod => [TETAPAN.produk.find(p => p.kod === kod) || stokAsal.find(p => p.kod === kod)].find(p => p && nampak(p));
const had = p => p.habis ? 0 : p.stok === undefined ? 99 : p.stok;
const kategori = data => [...new Set(data.map(p => p.kat))];
// Kategori = kategori item + kategori tambahan (termasuk yang belum ada item).
const katTambahan = data => data.kategori || ["Corsage Flower"];
// Susunan kategori boleh ditetapkan admin (data.susunKat)
const senaraiKategori = (data = TETAPAN) => { const u = data.susunKat || [], n = k => (u.indexOf(k) + 1) || 999; return [...new Set([...kategori(data.produk), ...katTambahan(data)])].sort((x, y) => n(x) - n(y)); };
const LANGKAH = { ms: ["Pilih design daripada katalog atau bina custom bouquet.", "Pilih tarikh dan isi maklumat.", "Kedai sahkan harga, kemudian bayar deposit.", "Hantar resit melalui WhatsApp."], en: ["Pick a design from the catalogue or build a custom bouquet.", "Choose a date and fill in your details.", "The shop confirms the price, then you pay the deposit.", "Send your receipt on WhatsApp."] };
const langkahOrder = (c = TETAPAN.caraOrder || LANGKAH) => t((c.ms?.length ? c.ms : LANGKAH.ms).join("\n"), (c.en?.length ? c.en : LANGKAH.en).join("\n")).split("\n");
const samaKat = (nama, data) => senaraiKategori(data).find(k => k.toLowerCase() === nama.toLowerCase());
const senaraiTroli = () => Object.keys(troli).map(k => { const p = cariItem(k); return p && { ...p, qty: Math.min(troli[k], had(p)) }; }).filter(p => p && p.qty > 0);
const jumlahProduk = () => senaraiTroli().reduce((s, p) => s + p.harga * p.qty, 0);

function gambar(p) {
  if (srcGambar(p.gambar)) return `<img class="gambar" src="${esc(srcGambar(p.gambar))}" alt="${esc(tx(p.nama))}" loading="lazy">`;
  if (p.img < 0) return '<div class="gambar">🌸</div>';
  const { lajur, baris } = TETAPAN.atlas;
  const x = (p.img % lajur) / (lajur - 1) * 100;
  const y = Math.floor(p.img / lajur) / (baris - 1) * 100;
  return `<div class="gambar" role="img" aria-label="${esc(tx(p.nama))}" style="background-image:url(gambar.jpg);background-size:${lajur * 100}% ${baris * 100}%;background-position:${x}% ${y}%"></div>`;
}
const kad = p => `<a class="produk" href="#/p/${encodeURIComponent(p.kod)}">${gambar(p)}<h3>${esc(tx(p.nama))}</h3><p>${rm(p.harga)}</p></a>`;
const kira = (kod, qty, aksi) => `<span class="kira"><button type="button" data-${aksi}="-1" data-kod="${esc(kod)}" aria-label="-">−</button><span>${qty}</span><button type="button" data-${aksi}="1" data-kod="${esc(kod)}" aria-label="+">+</button></span>`;

function lukisLaci() {
  const isi = senaraiTroli();
  $("#bil").textContent = isi.reduce((s, p) => s + p.qty, 0);
  $("#laci").innerHTML = `
    <div class="tajuk"><h2>${t("Troli anda", "Your cart")}</h2><button class="ikon" data-tutup type="button">✕</button></div>
    ${isi.map(p => `<div class="item">${gambar(p)}
      <div><b>${esc(tx(p.nama))}</b><br>${rm(p.harga)}<br>${kira(p.kod, p.qty, "ubah")}
        <button class="ikon" type="button" data-buang="${esc(p.kod)}" aria-label="${t("Buang", "Remove")}">🗑️</button></div>
      <div>${rm(p.harga * p.qty)}</div></div>`).join("") || `<p>${t("Troli masih kosong.", "Your cart is empty.")}</p>`}
    ${isi.length ? `
    <label>${t("Kad ucapan / arahan khas", "Message card / special instructions")}<textarea id="catatan" rows="3">${esc(catatan)}</textarea></label>
    <p class="jumlah besar"><span>${t("Anggaran jumlah", "Estimated total")}</span><span>${rm(jumlahProduk())}</span></p>
    <p><small>${t("Caj penghantaran dikira semasa checkout.", "Shipping is calculated at checkout.")}</small></p>
    <a class="btn penuh" href="#/checkout">Check out</a>` : ""}`;
  simpan("fa_troli", troli);
}
const laci = buka => { $("#laci").hidden = $("#tirai").hidden = !buka; };

/* ---------- Halaman ---------- */
let kuantiti = 1;

function utama() {
  const contoh = ["M7", "L7", "XL3", "S24", "FV2", "M9", "HB1", "S18", "L12", "FP4"].map(cariItem).filter(Boolean);
  const u = TETAPAN.utama || {}, teks = k => u[`${k}_${bahasa}`] || u[`${k}_ms`];
  const pilihan = TETAPAN.produk.filter(p => p.pilihan && nampak(p));
  return `
    ${teks("pengumuman") ? `<p class="nota pengumuman">📣 ${esc(teks("pengumuman"))}</p>` : ""}
    <section class="hero">
      ${imej(u.banner)}
      <h1>${esc(teks("tajuk") || t("Bunga yang tidak pernah layu 🌸", "Flowers that never wilt 🌸"))}</h1>
      <p>${esc(teks("teks") || t("Bouquet buatan tangan dengan penghantaran pos ke Semenanjung Malaysia.", "Handmade bouquets, posted across Peninsular Malaysia."))}</p>
      <a class="btn" href="#/c/${encodeURIComponent(kategori(TETAPAN.produk)[0])}">${t("Lihat bouquet", "Shop bouquets")}</a>
      <a class="btn putih" href="#/custom">${t("Custom bouquet", "Custom bouquet")}</a>
    </section>
    ${blokUtama()}
    <h2>Ready Stock</h2>
    ${senaraiStok(stokAsal.filter(p => p.stok > 0 && nampak(p)).slice(0, 4))}
    <p><a href="#/ready">${t("Lihat semua", "View all")} →</a></p>
    <h2>Pre-order</h2>
    <div class="grid">${(pilihan.length ? pilihan : contoh).map(kad).join("")}</div>
    <p><a href="#/preorder">${t("Lihat semua", "View all")} →</a></p>
    <h2>${t("Cara order", "How to order")}</h2>
    <ol class="langkah">${langkahOrder().map(x => `<li>${esc(x)}</li>`).join("")}</ol>
    ${kandunganAsal.ulasan.length ? `<h2>${t("Kata pelanggan", "Kind words")}</h2>${kandunganAsal.ulasan.slice(0, 3).map(kadUlasan).join("")}<p><a href="#/reviews">${t("Lihat semua ulasan", "View all reviews")} →</a></p>` : ""}`;
}

const kategoriKosong = kat => `<div class="kad"><p>${t("Item akan ditambah tidak lama lagi.", "Items will be added soon.")}</p><a class="btn wa penuh" href="${esc(waUrl(t("Hai, saya ingin tanya tentang ", "Hi, I would like to ask about ") + tx(kat)))}">${t("Tanya di WhatsApp", "Ask on WhatsApp")}</a></div>`;
function katalog(kat) {
  const isi = TETAPAN.produk.filter(p => p.kat === kat && nampak(p));
  return `<p><a href="#/preorder">‹ Pre-order</a></p><h1>${esc(tx(kat))}</h1>${isi.length ? `<div class="grid">${isi.map(kad).join("")}</div>` : kategoriKosong(kat)}
    <p class="nota">${t("Untuk custom order, harga mengikut hasil siap.", "For custom orders, the price depends on the finished product.")}</p>`;
}

function hasilCarian(q) {
  const s = q.trim().toLowerCase();
  const list = s ? [...stokAsal, ...TETAPAN.produk].filter(nampak).filter(p => `${p.kod} ${p.nama} ${tx(p.nama)}`.toLowerCase().includes(s)) : [];
  return list.map(kad).join("") || (s ? `<p>${t("Tiada item dijumpai.", "No items found.")}</p>` : "");
}
const carian = () => `<h1>${t("Cari", "Search")}</h1><input id="cari" type="search" placeholder="${t("Nama atau kod, contoh: S12", "Name or code, e.g. S12")}"><p></p><div id="hasil" class="grid"></div>`;

function butiran(kod) {
  const p = cariItem(kod);
  if (!p) return `<p>${t("Item tidak dijumpai.", "Item not found.")}</p>`;
  const tanya = `${t("Hai FA Petals Gallery! Saya ingin order:", "Hi FA Petals Gallery! I would like to order:")}\n[${p.kod}] ${tx(p.nama)}\n${rm(p.harga)} x ${kuantiti} = ${rm(p.harga * kuantiti)}`;
  return `<div class="butiran">
    <div class="kad">${galeri(p)}</div>
    <div>
      <small>FA Petals Gallery · ${esc(tx(p.kat))}</small>
      <h1>${esc(tx(p.nama))}</h1>
      <p class="harga">${rm(p.harga)}</p>
      <p><span class="label">${p.habis ? t("Tidak tersedia buat masa ini", "Currently unavailable") : p.stok === undefined ? "Pre-order" : p.stok > 0 ? "Ready stock: " + p.stok : t("Habis", "Sold out")}</span></p>
      ${had(p) ? `<p>${t("Kuantiti", "Quantity")}<br>${kira(p.kod, kuantiti, "qty")}</p>
      <button class="btn putih penuh" type="button" data-tambah="${esc(p.kod)}">${t("Masukkan ke troli", "Add to cart")}</button>
      <button class="btn penuh" type="button" data-beli="${esc(p.kod)}">${t("Beli sekarang", "Buy it now")}</button>` : ""}
      <a class="btn wa penuh" href="${esc(waUrl(tanya))}">${t("Order melalui WhatsApp", "Order on WhatsApp")}</a>
      <p>${esc(tx(p.info))}<br>${t("Kod item", "Item code")}: ${esc(p.kod)}</p>
      <p class="nota">${p.pos ? t("✓ Boleh dipos atau self-pickup.", "✓ Available for postage or self-pickup.") : t("Tidak boleh dipos. Self-pickup sahaja.", "Cannot be posted. Self-pickup only.")}</p>
    </div></div>`;
}

/* ---------- Checkout ---------- */
function hariIni() {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
const medanForm = (nama, label, extra = "") => `<label>${label}<input name="${nama}" ${extra}></label>`;

function checkout() {
  if (!senaraiTroli().length) return `<p>${t("Troli masih kosong.", "Your cart is empty.")} <a href="#/">${t("Kembali ke kedai", "Back to shop")}</a></p>`;
  return `<div class="sempit"><h1>Checkout</h1>
  <form id="checkout" novalidate>
    <h2>${t("Maklumat anda", "Contact")}</h2>
    ${medanForm("nama", t("Nama anda", "Your name"), 'autocomplete="name"')}
    ${medanForm("telefon", t("No. telefon anda", "Your phone number"), 'type="tel"')}
    <h2>${t("Penghantaran", "Delivery")}</h2>
    <div class="pilih2">
      <label><input type="radio" name="cara" value="pos" checked>📦 ${t("Pos", "Ship")}</label>
      <label><input type="radio" name="cara" value="pickup">📍 Self-pickup</label>
    </div>
    <p>${t("Tarikh diperlukan", "Date needed")}</p>
    ${kotakKalendar("pilih")}
    <div id="alamatBox">
      <div class="dua">${medanForm("depan", t("Nama depan penerima", "Recipient first name"))}${medanForm("belakang", t("Nama akhir", "Last name"))}</div>
      ${medanForm("alamat", t("Alamat", "Address"), 'autocomplete="street-address"')}
      ${medanForm("unit", t("Unit, tingkat (pilihan)", "Apartment, suite (optional)"))}
      <div class="dua">${medanForm("poskod", t("Poskod", "Postcode"), 'inputmode="numeric" maxlength="5"')}${medanForm("bandar", t("Bandar", "City"))}</div>
      <label>${t("Negeri", "State")}<select name="negeri"><option value="">${t("Pilih negeri", "Choose a state")}</option>${TETAPAN.negeri.map(n => `<option>${esc(n.nama)}</option>`).join("")}</select></label>
      ${medanForm("telPenerima", t("Telefon penerima", "Recipient phone"), 'type="tel"')}
    </div>
    <h2>${t("Ringkasan pesanan", "Order summary")}</h2>
    <div class="kad" id="ringkasan"></div>
    <h2>${t("Bayaran", "Payment")}</h2>
    <p class="nota">${t("Tiada bayaran dibuat di website ini. Selepas pesanan disahkan, kedai akan beri maklumat bayaran melalui WhatsApp.", "No payment is taken on this website. After confirming your order, the shop will share payment details on WhatsApp.")}</p>
    <p class="ralat" id="ralat" role="alert"></p>
    <button class="btn penuh">${t("Selesaikan pesanan", "Complete order")}</button>
  </form></div>`;
}

function caj(f) {
  if (f.cara.value === "pickup") return { nilai: 0 };
  const n = TETAPAN.negeri.find(x => x.nama === f.negeri.value);
  if (!n) return { nilai: null };
  return { nilai: n.caj === "" ? null : Number(n.caj), tutup: !n.buka };
}

function lukisRingkasan() {
  const f = $("#checkout");
  if (!f) return;
  $("#alamatBox").hidden = f.cara.value === "pickup";
  const c = caj(f);
  const teks = c.tutup ? t("Kawasan tidak tersedia", "Area not available") : c.nilai !== null ? rm(c.nilai) : f.negeri.value ? t("Akan disahkan oleh FA Petals Gallery", "To be confirmed by FA Petals Gallery") : t("Pilih negeri", "Choose a state");
  $("#ringkasan").innerHTML = senaraiTroli().map(p => `<div class="item">${gambar(p)}<div>${esc(tx(p.nama))}<br><small>x ${p.qty}</small></div><div>${rm(p.harga * p.qty)}</div></div>`).join("") + `
    <p class="jumlah"><span>Subtotal</span><span>${rm(jumlahProduk())}</span></p>
    <p class="jumlah"><span>${t("Penghantaran", "Shipping")}</span><span>${teks}</span></p>
    <p class="jumlah besar"><span>${c.nilai === null ? t("Jumlah (belum termasuk pos)", "Total (before shipping)") : t("Jumlah", "Total")}</span><span>${rm(jumlahProduk() + (c.nilai || 0))}</span></p>`;
}

function hantarPesanan(f) {
  const v = Object.fromEntries(new FormData(f));
  const pos = v.cara === "pos";
  const telOk = s => /^01\d{8,9}$/.test(s.replace(/[\s-]/g, ""));
  const c = caj(f);
  let ralat = "";
  if (!v.nama.trim() || !telOk(v.telefon)) ralat = t("Isi nama dan nombor telefon yang sah.", "Enter your name and a valid phone number.");
  else if (!tarikhKosong(v.tarikh)) ralat = t("Pilih tarikh yang masih kosong.", "Choose an available date.");
  else if (pos && senaraiTroli().some(p => !p.pos)) ralat = t("Ada item yang tidak boleh dipos. Pilih self-pickup.", "An item cannot be posted. Choose self-pickup.");
  else if (pos && (!v.depan.trim() || !v.alamat.trim() || !v.bandar.trim() || !telOk(v.telPenerima))) ralat = t("Lengkapkan maklumat penerima.", "Complete the recipient details.");
  else if (pos && !/^\d{5}$/.test(v.poskod)) ralat = t("Poskod mesti 5 digit.", "Postcode must be 5 digits.");
  else if (pos && /^(87|88|89|90|91|93|94|95|96|97|98)/.test(v.poskod)) ralat = t("Maaf, Sabah, Sarawak dan Labuan tidak diliputi.", "Sorry, we do not ship to Sabah, Sarawak or Labuan.");
  else if (pos && !v.negeri) ralat = t("Pilih negeri.", "Choose a state.");
  else if (c.tutup) ralat = t("Kawasan ini tidak tersedia.", "This area is not available.");
  $("#ralat").textContent = ralat;
  if (ralat) return;

  const id = "FA-" + Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "X");
  const teks = [
    t("Hai FA Petals Gallery! Ini pesanan saya:", "Hi FA Petals Gallery! Here is my order:"),
    `${t("No. pesanan", "Order no.")}: ${id}`,
    ...senaraiTroli().map(p => `- [${p.kod}] ${tx(p.nama)} x ${p.qty} = ${rm(p.harga * p.qty)}`),
    `${t("Nama", "Name")}: ${v.nama} (${v.telefon})`,
    `${t("Cara", "Method")}: ${pos ? t("Pos", "Postage") : "Self-pickup"}`,
    `${t("Tarikh", "Date")}: ${v.tarikh}`,
    pos ? `${t("Penerima", "Recipient")}: ${v.depan} ${v.belakang} (${v.telPenerima})\n${t("Alamat", "Address")}: ${[v.unit, v.alamat, v.poskod + " " + v.bandar, v.negeri].filter(Boolean).join(", ")}` : "",
    catatan.trim() && `${t("Kad ucapan / arahan", "Message / instructions")}: ${catatan.trim()}`,
    pos ? `${t("Caj pos", "Shipping")}: ${c.nilai === null ? t("mohon disahkan", "please confirm") : rm(c.nilai)}` : "",
    `${c.nilai === null ? t("Jumlah (belum termasuk pos)", "Total (before shipping)") : t("Jumlah", "Total")}: ${rm(jumlahProduk() + (c.nilai || 0))}`
  ].filter(Boolean).join("\n");
  simpan("fa_pesanan", [{ id, teks, pos }, ...baca("fa_pesanan", [])].slice(0, 10));
  troli = {}; catatan = ""; simpan("fa_catatan", "");
  location.hash = "#/order/" + id;
}

function pengesahan(id) {
  const o = baca("fa_pesanan", []).find(x => x.id === id);
  if (!o) return `<p>${t("Pesanan tidak dijumpai.", "Order not found.")}</p>`;
  return `<div class="sempit kad"><h1>${t("Satu langkah lagi", "One more step")}</h1>
    <p>${t("No. pesanan anda", "Your order number")}: <b>${esc(o.id)}</b></p>
    <p>${t("Kedai belum menerima pesanan ini. Tekan butang di bawah, kemudian tekan Send di WhatsApp.", "The shop has not received this order yet. Tap the button below, then tap Send in WhatsApp.")}</p>
    <a class="btn wa penuh" href="${esc(waUrl(o.teks))}">${t("Hantar pesanan via WhatsApp", "Send order on WhatsApp")}</a>
    ${o.pos ? `<p>${t("Simpan nombor pesanan untuk menjejak bungkusan.", "Keep this order number to track your parcel.")}</p>` : ""}</div>`;
}

/* ---------- Jejak pesanan ---------- */
const PERINGKAT = [["terima", "Pesanan disahkan", "Order confirmed"], ["siap", "Sedang disediakan", "Being prepared"], ["pos", "Sudah dipos", "Posted"], ["sampai", "Diterima", "Delivered"]];

function hasilJejak(q) {
  const id = q.trim().toUpperCase();
  if (!id) return "";
  const o = statusTracking.find(x => x.id.toUpperCase() === id);
  if (!o) return `<div class="kad"><p>${t("Status untuk nombor ini belum dikemas kini.", "There is no update for this number yet.")}</p>
    <a class="btn wa penuh" href="${esc(waUrl(t("Hai, saya ingin semak pesanan ", "Hi, I would like to check order ") + id))}">${t("Tanya di WhatsApp", "Ask on WhatsApp")}</a></div>`;
  const kini = PERINGKAT.findIndex(s => s[0] === o.status);
  return `<div class="kad"><h2>${esc(o.id)}</h2>
    <ul class="langkah status">${PERINGKAT.map((s, i) => `<li class="${i <= kini ? "siap" : ""}">${t(s[1], s[2])}</li>`).join("")}</ul>
    ${o.kurier ? `<p>${t("Kurier", "Courier")}: <b>${esc(o.kurier)}</b></p>` : ""}
    ${o.no ? `<p>${t("No. tracking", "Tracking no.")}: <b>${esc(o.no)}</b></p><button class="btn putih penuh" type="button" data-salin="${esc(o.no)}">${t("Salin no. tracking", "Copy tracking number")}</button>` : ""}
    ${/^https:\/\//.test(o.link || "") ? `<a class="btn penuh" href="${esc(o.link)}" target="_blank" rel="noreferrer">${t("Buka tracking kurier", "Open courier tracking")}</a>` : ""}
    <p><small>${t("Dikemas kini", "Updated")}: ${esc(o.tarikh || "")}</small></p></div>`;
}

function jejak() {
  const saya = baca("fa_pesanan", []).filter(o => o.pos);
  return `<div class="sempit"><h1>${t("Jejak Pesanan", "Track Order")}</h1>
    <p>${t("Untuk pesanan yang dipos sahaja.", "For posted orders only.")}</p>
    <form id="jejak"><label>${t("No. pesanan", "Order number")}<input name="pesanan" placeholder="FA-XXXXXX" autocapitalize="characters"></label><button class="btn penuh">${t("Semak", "Check")}</button></form>
    <div id="hasilJejak"></div>
    ${saya.length ? `<p>${t("Pesanan dari telefon ini:", "Orders from this device:")} ${saya.map(o => `<button class="ikon" type="button" data-jejak="${esc(o.id)}">${esc(o.id)}</button>`).join(" ")}</p>` : ""}</div>`;
}

/* ---------- Admin ---------- */
const cap = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ":" + h; };
// Draf lama (fail sudah dikemas kini) dibuang supaya storan telefon tidak penuh.
function drafBaru(kunci, asal) {
  const teks = JSON.stringify(asal), c = cap(teks), d = baca(kunci, null);
  if (d && (d.asal === c || d.asal === teks)) return { asal: c, data: d.data };
  try { localStorage.removeItem(kunci); } catch {}
  return { asal: c, data: JSON.parse(teks) };
}
const simpanDraf = (kunci, d) => {
  try { localStorage.setItem(kunci, JSON.stringify(d)); return true; }
  catch { alert(t("Storan penuh. Muat turun fail sekarang dan upload ke GitHub.", "Storage is full. Download the file now and upload it to GitHub.")); return false; }
};
// Kecilkan gambar daripada telefon sebelum disimpan.
function kecilkan(fail, maks = 500) {
  return new Promise((ok, gagal) => {
    const img = new Image(), url = URL.createObjectURL(fail);
    img.onload = () => {
      const s = Math.min(1, maks / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = gagal;
    img.src = url;
  });
}
const tidakBoleh = () => alert(t("Gambar tidak boleh dibaca. Cuba JPG atau PNG.", "Could not read the photo. Try JPG or PNG."));
const draf = drafBaru("fa_draf", TETAPAN);
const asalJejak = JSON.stringify(statusTracking);
let drafJejak = baca("fa_drafjejak", null);
if (!drafJejak || drafJejak.asal !== asalJejak) drafJejak = { asal: asalJejak, data: JSON.parse(asalJejak) };
let cariAdmin = "";

const medan = (jenis, i, kunci, label, nilai) => `<label>${label}<input data-jenis="${jenis}" data-i="${i}" data-kunci="${kunci}" value="${esc(nilai)}"></label>`;

function lukisItemAdmin() {
  const q = cariAdmin.toLowerCase();
  const hasil = draf.data.produk.map((p, i) => ({ p, i })).filter(({ p }) => q && `${p.kod} ${p.nama} ${p.kat}`.toLowerCase().includes(q)).slice(0, 40);
  $("#senaraiAdmin").innerHTML = !q ? "" : hasil.map(({ p, i }) => `
    <details class="kad"><summary>${esc(p.kod)} · ${esc(p.nama)} · ${rm(p.harga)}</summary>
      ${medan("produk", i, "kod", t("Kod item", "Item code"), p.kod)}
      ${medan("produk", i, "nama", t("Nama", "Name"), p.nama)}
      ${medan("produk", i, "kat", t("Kategori", "Category"), p.kat)}
      ${medan("produk", i, "harga", t("Harga (RM)", "Price (RM)"), p.harga)}
      ${medan("produk", i, "info", t("Penerangan", "Description"), p.info)}
      ${gambar(p)}
      ${galeriAdmin(p, i)}
      <label>${t("Upload gambar baharu", "Upload a new photo")}<input type="file" accept="image/*" data-foto="${i}"></label>
      ${p.gambar ? `<p><button class="ikon" type="button" data-buangfoto="${i}">${t("Buang gambar yang diupload", "Remove uploaded photo")}</button></p>` : ""}
      <label><input type="checkbox" data-jenis="produk" data-i="${i}" data-kunci="pos" ${p.pos ? "checked" : ""}>${t("Boleh dipos", "Can be posted")}</label>
      <label><input type="checkbox" data-jenis="produk" data-i="${i}" data-kunci="habis" ${p.habis ? "checked" : ""}>${t("Tidak tersedia", "Unavailable")}</label>
      <label><input type="checkbox" data-jenis="produk" data-i="${i}" data-kunci="pilihan" ${p.pilihan ? "checked" : ""}>${t("Tunjuk di muka depan", "Feature on homepage")}</label>
      <button class="btn putih" type="button" data-padam="${i}">${t("Padam item", "Delete item")}</button>
    </details>`).join("") || `<p>${t("Tiada item dijumpai.", "No items found.")}</p>`;
}

function admin() {
  const d = draf.data;
  return `<div class="sempit"><h1>Admin Dashboard</h1>
    ${ringkasanAdmin()}
    <p class="nota">${t("Perubahan di sini ialah draf. Tekan Terbitkan supaya customer nampak.", "Changes here are drafts. Tap Publish so customers can see them.")}</p>
    ${kotakImport()}
    ${barTerbit()}
    ${editorUtama()}

    
    <h2>${t("Tarikh tempahan", "Booking dates")}</h2>
    <div class="kad">
      <label>${t("Hari notis minimum (0 = boleh order hari sama)", "Minimum notice in days (0 = same day)")}<input id="hariAwal" inputmode="numeric" value="${drafJadual.data.awal}"></label>
      ${kotakKalendar("admin")}
      <button class="btn penuh" type="button" data-muat="jadual">${t("Muat turun", "Download")} jadual.js</button>
    </div>

    <h2>${t("Status pos pelanggan", "Customer postage status")}</h2>
    <form id="borangJejak" class="kad">
      <label>${t("No. pesanan", "Order number")}<input name="pesanan" placeholder="FA-XXXXXX" autocapitalize="characters"></label>
      <label>Status<select name="status">${PERINGKAT.map(s => `<option value="${s[0]}">${t(s[1], s[2])}</option>`).join("")}</select></label>
      <label>${t("Kurier", "Courier")}<input name="kurier" placeholder="Pos Laju, J&T..."></label>
      <label>${t("No. tracking", "Tracking number")}<input name="no" autocapitalize="characters"></label>
      <label>${t("Pautan tracking kurier (pilihan, bermula https://)", "Courier tracking link (optional, starts with https://)")}<input name="link" type="url" autocapitalize="none"></label>
      <button class="btn penuh">${t("Simpan status", "Save status")}</button>
    </form>
    ${drafJejak.data.map((o, i) => `<div class="kad"><b>${esc(o.id)}</b> · ${esc(o.status)} ${esc(o.no)}<br>
      <button class="ikon" type="button" data-editjejak="${i}">Edit</button> <button class="ikon" type="button" data-padamjejak="${i}">${t("Padam", "Delete")}</button></div>`).join("")}
    <button class="btn penuh" type="button" data-muat="tracking">${t("Muat turun", "Download")} tracking.js</button>

    <h2>${t("Kategori Pre-order", "Pre-order categories")}</h2>
    <form id="katBaru" class="kad">
      ${medanForm("kat", t("Nama kategori baharu", "New category name"))}
      <button class="btn penuh">+ ${t("Tambah kategori", "Add category")}</button>
      <button class="btn putih penuh" type="button" data-muat="data">${t("Muat turun", "Download")} data.js</button>
    </form>

    ${editorKategori()}

    <h2>${t("Tambah item baharu", "Add a new item")}</h2>
    <form id="baharu" class="kad">
      ${medanForm("kod", t("Kod item", "Item code"), 'placeholder="S35"')}
      ${medanForm("nama", t("Nama", "Name"))}
      ${medanForm("kat", t("Kategori", "Category"), 'list="senaraiKat"')}
      <datalist id="senaraiKat">${senaraiKategori(d).map(k => `<option value="${esc(k)}">`).join("")}</datalist>
      ${medanForm("harga", t("Harga (RM)", "Price (RM)"), 'inputmode="decimal"')}
      ${medanForm("info", t("Penerangan", "Description"))}
      <label>${t("Gambar", "Photo")}<input type="file" name="foto" accept="image/*"></label>
      <label><input type="checkbox" name="pos" checked>${t("Boleh dipos", "Can be posted")}</label>
      <button class="btn penuh">+ ${t("Tambah item", "Add item")}</button>
    </form>
    <h2>${t("Edit atau padam item", "Edit or delete items")} (${d.produk.length})</h2>
    <input id="cariAdmin" type="search" placeholder="${t("Cari kod atau nama", "Search code or name")}" value="${esc(cariAdmin)}">
    <div id="senaraiAdmin"></div>
    <h2>${t("Caj pos ikut negeri", "Shipping fee by state")}</h2>
    <p>${t("Kosongkan jika mahu sahkan secara manual.", "Leave blank to confirm manually.")}</p>
    ${d.negeri.map((n, i) => `<div class="kad">${medan("negeri", i, "caj", esc(n.nama) + " (RM)", n.caj)}
      <label><input type="checkbox" data-jenis="negeri" data-i="${i}" data-kunci="buka" ${n.buka ? "checked" : ""}>${t("Penghantaran tersedia", "Shipping available")}</label></div>`).join("")}
    <button class="btn penuh" type="button" data-muat="data">${t("Muat turun", "Download")} data.js</button>
    ${adminLaman()}
    ${barTerbit()}</div>`;
}

const nombor = s => Number(String(s).trim().replace(",", "."));
const kodDiguna = (kod, kecuali) => draf.data.produk.some((p, i) => i !== kecuali && p.kod.toLowerCase() === kod.toLowerCase());
function muatTurun(nama, isi) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([isi], { type: "text/javascript" }));
  a.download = nama;
  a.click();
}
const semulaAdmin = () => { const y = scrollY; if (!dibuka() || location.hash !== "#admin") { papar(); return scrollTo(0, y); } $("#halaman").innerHTML = barAdmin() + admin(); lukisItemAdmin(); lukisSemuaKalendar(); scrollTo(0, y); };

/* ---------- Laluan ---------- */
function lukisRangka() {
  document.documentElement.lang = bahasa;
  $("#bahasa").textContent = t("EN", "BM");
  const kini = decodeURIComponent(location.hash);
  const link = (h, label) => `<a href="${esc(h)}" class="${kini === h || (h === "#/" && !kini) ? "aktif" : ""}">${esc(label)}</a>`;
  $("#menu").innerHTML = link("#/", t("Utama", "Home")) + link("#/ready", "Ready Stock") + link("#/preorder", "Pre-order") + link("#/custom", "Custom") +
    link("#/reviews", t("Ulasan", "Reviews")) + link("#/faq", "FAQ") + link("#/terms", t("Terma", "Terms")) + link("#/track", t("Jejak Pesanan", "Track Order"));
  $("#kaki").innerHTML = `<p>FA Petals Gallery<br><a href="${waUrl("")}">WhatsApp +60176450729</a></p>`;
}

function papar() {
  let h = location.hash;
  try { h = decodeURIComponent(h); } catch {}
  const [, laman, ...baki] = h.split("/");
  const arg = baki.join("/");
  $("#halaman").innerHTML = h.startsWith("#admin") ? (!dibuka() ? halamanMasuk() : barAdmin() + (h === "#admin-bahan" || h === "#admin-stok" ? halamanBahan() : h === "#admin-kos" ? halamanKira() : h === "#admin-media" ? halamanMedia() : h === "#admin-kewangan" ? kewangan() : h === "#admin-order" ? halamanPesanan() : h === "#admin-sync" ? halamanSync() : h === "#admin-tempahan" ? halamanTempahan() : h === "#admin-gaji" ? halamanGaji() : admin())) :
    laman === "c" ? katalog(arg) : laman === "p" ? butiran(arg) : laman === "search" ? carian() :
    laman === "custom" ? custom() : laman === "ready" ? readyStock() : laman === "preorder" ? preorder() : laman === "reviews" ? ulasanHalaman() : laman === "faq" ? teksHalaman("faq", "FAQ") : laman === "terms" ? teksHalaman("terma", t("Terma & Syarat", "Terms & Conditions")) : laman === "checkout" ? checkout() : laman === "order" ? pengesahan(arg) :
    laman === "track" ? jejak() : utama();
  lukisRangka();
  lukisLaci();
  lukisRingkasan();
  lukisCustom();
  if (h === "#admin" && dibuka()) lukisItemAdmin();
  if ((h === "#admin-bahan" || h === "#admin-stok") && dibuka()) lukisBahan();
  if (h === "#admin-kos" && dibuka()) lukisJumlah();
  if (h === "#admin-kewangan" && dibuka()) lukisKos();
  if (h === "#admin-order" && dibuka()) { lukisSenarai(); lukisBarisJual(); }
  lukisSemuaKalendar();
}
addEventListener("hashchange", () => { kuantiti = 1; laci(false); papar(); scrollTo(0, 0); });

$("#bahasa").addEventListener("click", () => {
  bahasa = t("en", "ms");
  simpan("fa_bahasa", bahasa);
  // simpan isian checkout semasa bertukar bahasa
  const f = $("#checkout") || $("#custom");
  const isian = f ? [...new FormData(f)] : [];
  papar();
  const baru = $("#checkout") || $("#custom");
  if (baru) {
    isian.forEach(([k, v]) => { if (k === "warna") baru.querySelector(`[name="warna"][value="${v}"]`).checked = true; else baru.elements[k].value = v; });
    lukisRingkasan(); lukisCustom(); lukisSemuaKalendar();
  }
});
$("#bukaTroli").addEventListener("click", () => laci(true));
$("#tirai").addEventListener("click", () => laci(false));

document.addEventListener("click", e => {
  const el = e.target.closest("button, a");
  if (!el) return;
  const d = el.dataset;
  if (el.matches('a[href="#/checkout"]')) laci(false);
  if ("tutup" in d) laci(false);
  if (d.qty) { kuantiti = Math.min(had(cariItem(d.kod)), Math.max(1, kuantiti + Number(d.qty))); papar(); }
  if (d.ubah) { troli[d.kod] = Math.min(had(cariItem(d.kod)), Math.max(1, troli[d.kod] + Number(d.ubah))); lukisLaci(); lukisRingkasan(); }
  if (d.buang) { delete troli[d.buang]; lukisLaci(); if (location.hash === "#/checkout") papar(); }
  if (d.tambah || d.beli) {
    const kod = d.tambah || d.beli;
    troli[kod] = Math.min(had(cariItem(kod)), (troli[kod] || 0) + kuantiti);
    lukisLaci();
    if (d.beli) location.hash = "#/checkout"; else laci(true);
  }
  if (d.salin) navigator.clipboard?.writeText(d.salin).then(() => alert(t("Sudah disalin.", "Copied.")), () => {});
  if (d.jejak) $("#hasilJejak").innerHTML = hasilJejak(d.jejak);
  if (d.padam && confirm(t("Padam item ini?", "Delete this item?"))) {
    draf.data.produk.splice(Number(d.padam), 1); simpanDraf("fa_draf", draf); semulaAdmin();
  }
  if (d.padamkat && confirm(t("Padam kategori ini?", "Delete this category?"))) {
    draf.data.kategori = katTambahan(draf.data).filter(k => k !== d.padamkat); simpanDraf("fa_draf", draf); semulaAdmin();
  }
  if (d.buangfoto) { draf.data.produk[d.buangfoto].gambar = ""; simpanDraf("fa_draf", draf); lukisItemAdmin(); }
  if (d.padamjejak && confirm(t("Padam status ini?", "Delete this status?"))) {
    drafJejak.data.splice(Number(d.padamjejak), 1); simpan("fa_drafjejak", drafJejak); semulaAdmin();
  }
  if (d.editjejak) {
    const o = drafJejak.data[d.editjejak], f = $("#borangJejak");
    ["status", "kurier", "no", "link"].forEach(k => { f.elements[k].value = o[k]; });
    f.elements.pesanan.value = o.id;
    f.scrollIntoView();
  }
  if (d.muat === "data") muatTurun("data.js", `// Data kedai\nconst TETAPAN = ${JSON.stringify(draf.data, null, 1)};\n`);
  if (d.muat === "jadual") muatTurun("jadual.js", `// Jadual tempahan (boleh dibaca umum)\nconst JADUAL = ${JSON.stringify(drafJadual.data, null, 1)};\n`);
  if (d.muat === "tracking") muatTurun("tracking.js", `// Status pos (boleh dibaca umum)\nconst TRACKING = ${JSON.stringify(drafJejak.data, null, 1)};\n`);
});

document.addEventListener("input", e => {
  if (e.target.id === "cari") $("#hasil").innerHTML = hasilCarian(e.target.value);
  if (e.target.id === "catatan") { catatan = e.target.value; simpan("fa_catatan", catatan); }
  if (e.target.id === "cariAdmin") { cariAdmin = e.target.value.trim(); lukisItemAdmin(); }
  if (e.target.closest("#checkout")) lukisRingkasan();
});

document.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f));
  if (f.id === "checkout") hantarPesanan(f);
  if (f.id === "jejak") $("#hasilJejak").innerHTML = hasilJejak(v.pesanan);
  if (f.id === "borangJejak") {
    const id = v.pesanan.trim().toUpperCase();
    if (!id) return alert(t("Isi no. pesanan.", "Enter the order number."));
    if (v.link && !v.link.startsWith("https://")) return alert(t("Pautan mesti bermula https://", "The link must start with https://"));
    const rekod = { id, status: v.status, kurier: v.kurier.trim(), no: v.no.trim(), link: v.link.trim(), tarikh: hariIni() };
    drafJejak.data = [rekod, ...drafJejak.data.filter(o => o.id !== id)];
    simpan("fa_drafjejak", drafJejak); semulaAdmin();
    alert(t("Disimpan dalam draf. Muat turun tracking.js dan upload ke GitHub.", "Saved as draft. Download tracking.js and upload it to GitHub."));
  }
  if (f.id === "katBaru") {
    const nama = v.kat.trim().replace(/\s+/g, " ");
    if (!nama) return alert(t("Isi nama kategori.", "Enter a category name."));
    if (samaKat(nama, draf.data)) return alert(t("Kategori ini sudah ada.", "This category already exists."));
    draf.data.kategori = [...katTambahan(draf.data), nama];
    if (!simpanDraf("fa_draf", draf)) return draf.data.kategori.pop();
    semulaAdmin();
    return alert(t("Kategori ditambah. Muat turun data.js dan upload ke GitHub supaya customer nampak.", "Category added. Download data.js and upload it to GitHub so customers can see it."));
  }
  if (f.id === "baharu") {
    const kod = v.kod.trim() || "NEW-" + Date.now().toString(36).slice(-5).toUpperCase(), harga = v.harga.trim() ? nombor(v.harga) : 0;
    if (kodDiguna(kod) || drafStok.data.some(p => p.kod.toLowerCase() === kod.toLowerCase())) return alert(t("Kod ini sudah digunakan.", "This code is already used."));
    if (!(harga >= 0)) return alert(t("Harga mesti nombor.", "Price must be a number."));
    const kat = v.kat.trim() || "Lain-lain";
    let foto = "";
    if (v.foto.size) { try { foto = await kecilkan(v.foto); } catch { return tidakBoleh(); } }
    if (kodDiguna(kod)) return;
    draf.data.produk.push({ kod, nama: v.nama.trim() || kod, kat: samaKat(kat, draf.data) || kat, harga, info: v.info.trim(), img: -1, gambar: foto, pos: !!v.pos, sorok: !!v.sorok || !v.harga.trim() });
    if (!simpanDraf("fa_draf", draf)) return draf.data.produk.pop(); cariAdmin = kod; semulaAdmin();
    alert(t("Item ditambah ke draf.", "Item added to draft."));
  }
});

document.addEventListener("change", e => {
  const i_foto = e.target.dataset.foto;
  if (i_foto !== undefined && e.target.files[0]) {
    const p = draf.data.produk[i_foto], lama = p.gambar;
    return kecilkan(e.target.files[0]).then(url => {
      p.gambar = url;
      if (!simpanDraf("fa_draf", draf)) p.gambar = lama;
      lukisItemAdmin();
      alert(t("Gambar disimpan dalam draf. Muat turun data.js dan upload ke GitHub.", "Photo saved as draft. Download data.js and upload it to GitHub."));
    }, tidakBoleh);
  }
  if (e.target.id === "hariAwal") {
    const n = e.target.value.trim();
    if (!/^\d{1,2}$/.test(n)) { alert(t("Masukkan nombor sahaja.", "Numbers only.")); return semulaAdmin(); }
    drafJadual.data.awal = Number(n); simpan("fa_drafjadual", drafJadual);
  }
  const { jenis, i, kunci } = e.target.dataset;
  if (!jenis) return;
  let nilai = e.target.type === "checkbox" ? e.target.checked : e.target.value.trim();
  if (kunci === "harga" || (kunci === "caj" && nilai !== "")) {
    if (nilai === "" || !(nombor(nilai) >= 0)) { alert(t("Masukkan nombor sahaja.", "Numbers only.")); return semulaAdmin(); }
    nilai = nombor(nilai);
  }
  if (kunci === "kod" && (!nilai || kodDiguna(nilai, Number(i)))) { alert(t("Kod kosong atau sudah digunakan.", "Code is empty or already used.")); return semulaAdmin(); }
  draf.data[jenis][i][kunci] = nilai;
  simpanDraf("fa_draf", draf);
});
