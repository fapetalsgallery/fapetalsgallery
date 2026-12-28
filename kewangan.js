// Dashboard kewangan. Data disimpan terenkripsi dalam telefon admin sahaja (lihat akaun.js).
let kew = { kos: {}, belian: [], jualan: [] };
let kewBulan = "", kewCari = "", barisJual = [];
const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const simpanKew = () => simpanPeti();
const duit = n => (n < 0 ? "- " : "") + rm(Math.abs(n));

function ringkasBulan(b) {
  const jual = kew.jualan.filter(j => j.tarikh.startsWith(b) && j.bayar !== false && !["batal", "sebutharga"].includes(j.status)), beli = kew.belian.filter(x => x.tarikh.startsWith(b));
  const baris = jual.flatMap(j => j.item);
  const sales = baris.reduce((s, i) => s + i.harga * i.qty, 0);
  const kosJual = baris.reduce((s, i) => s + (i.kos || 0) * i.qty, 0);
  const barang = beli.filter(x => x.jenis === "barang").reduce((s, x) => s + x.jumlah, 0);
  const lain = beli.filter(x => x.jenis === "lain").reduce((s, x) => s + x.jumlah, 0);
  const gaji = (kew.slip || []).filter(s => s.bulan === b).reduce((n, s) => n + kasar(s) + (s.majikan || 0), 0);
  return { sales, kosJual, kasar: sales - kosJual, lain, gaji, bersih: sales - kosJual - lain - gaji, barang, tunai: sales - barang - lain - gaji, pesanan: jual.length, tiadaKos: baris.filter(i => i.kos === null).length };
}

function lukisKos() {
  const q = kewCari.toLowerCase();
  const list = [...drafStok.data, ...TETAPAN.produk].filter(p => q ? `${p.kod} ${p.nama} ${p.kat}`.toLowerCase().includes(q) : kew.kos[p.kod] !== undefined).slice(0, 30);
  $("#senaraiKos").innerHTML = list.map(p => {
    const k = kew.kos[p.kod];
    return `<div class="kad"><b>${esc(p.kod)}</b> · ${esc(p.nama)}<br><small>${t("Harga jual", "Selling price")}: ${rm(p.harga)}${k !== undefined ? ` · ${t("Untung seunit", "Profit per unit")}: ${duit(p.harga - k)}` : ""}</small>
      <label>${t("Harga kos (RM)", "Cost price (RM)")}<input inputmode="decimal" data-kos="${esc(p.kod)}" value="${k ?? ""}"></label></div>`;
  }).join("") || `<p><small>${q ? t("Tiada item dijumpai.", "No items found.") : t("Cari item untuk isi harga kos.", "Search for an item to enter its cost.")}</small></p>`;
}

const lukisBarisJual = () => {
  $("#barisJual").innerHTML = barisJual.map((i, n) => `<p class="jumlah"><span>[${esc(i.kod)}] ${esc(i.nama)} x ${i.qty}</span><span>RM <input data-hargabaris="${n}" inputmode="decimal" value="${i.harga}" aria-label="${t("Harga seunit", "Unit price")}" style="width:6em;display:inline-block"> <button type="button" class="ikon" data-k="buangbaris" data-n="${n}">✕</button></span></p>`).join("");
};

function kewangan() {
  const kini = isoTarikh(new Date()), bulanKini = kini.slice(0, 7);
  if (!kewBulan) kewBulan = bulanKini;
  const bulan = [...new Set([bulanKini, kewBulan, ...kew.jualan.map(j => j.tarikh.slice(0, 7)), ...kew.belian.map(x => x.tarikh.slice(0, 7)), ...(kew.slip || []).map(s => s.bulan)])].sort().reverse();
  const r = ringkasBulan(kewBulan);
  const baris = (label, n, kelas = "") => `<p class="jumlah ${kelas}"><span>${label}</span><span>${duit(n)}</span></p>`;
  const rekod = (jenis, x, teks, n) => `<p class="jumlah"><span>${x.tarikh.slice(8)}hb · ${teks}</span><span>${rm(n)} <button type="button" class="ikon" data-k="padam" data-jenisrekod="${jenis}" data-id="${x.id}" aria-label="${t("Padam", "Delete")}">🗑️</button></span></p>`;
  return `<div class="sempit"><h1>${t("Dashboard Kewangan", "Finance Dashboard")}</h1>
    <p class="nota">${t("Data ini dienkripsi. Untuk kongsi dengan peranti lain, sambungkan Sync. Buat backup selalu.", "This data is encrypted. To share it with other devices, connect Sync. Back it up often.")}</p>

    <label>${t("Bulan", "Month")}<select id="kewBulan">${bulan.map(b => `<option value="${b}" ${b === kewBulan ? "selected" : ""}>${namaBulan(+b.slice(0, 4), +b.slice(5) - 1)}</option>`).join("")}</select></label>
    <div class="kad">
      ${baris(`${t("Sales", "Sales")} (${r.pesanan} ${t("pesanan", "orders")})`, r.sales)}
      ${baris(t("Tolak: kos item terjual", "Less: cost of items sold"), r.kosJual)}
      ${baris(t("Untung kasar", "Gross profit"), r.kasar)}
      ${baris(t("Tolak: perbelanjaan lain", "Less: other expenses"), r.lain)}
      ${baris(t("Tolak: gaji staf", "Less: staff salaries"), r.gaji)}
      ${baris(r.bersih < 0 ? t("RUGI bersih", "Net LOSS") : t("UNTUNG bersih", "Net PROFIT"), r.bersih, `besar ${r.bersih < 0 ? "ralat" : "untung"}`)}
    </div>
    <div class="kad">
      ${baris(t("Kos pembelian barang bulan ini", "Stock purchases this month"), r.barang)}
      ${baris(t("Baki tunai (sales − belian − lain − gaji)", "Cash balance (sales − purchases − other − salaries)"), r.tunai)}
    </div>
    <button class="btn penuh" type="button" data-u="laporan">📄 ${t("Laporan untung PDF", "Profit report PDF")}</button>
    <button class="btn putih penuh" type="button" data-u="kongsilaporan">📤 ${t("Kongsi laporan", "Share report")}</button>
    <p><small>${t("Jangan rekod gaji sekali lagi sebagai perbelanjaan lain.", "Do not record salaries again as other expenses.")}</small></p>
    ${r.tiadaKos ? `<p class="nota ralat">${t(`${r.tiadaKos} baris jualan tiada harga kos, jadi untung nampak lebih tinggi daripada sebenar.`, `${r.tiadaKos} sale line(s) have no cost price, so profit looks higher than it is.`)}</p>` : ""}

    <h2>${t("Sales setiap bulan", "Monthly sales")}</h2>
    <div class="kad gulung"><table><tr><th>${t("Bulan", "Month")}</th><th>Sales</th><th>${t("Untung/Rugi", "Profit/Loss")}</th></tr>
      ${bulan.map(b => { const x = ringkasBulan(b); return `<tr><td>${b}</td><td>${rm(x.sales)}</td><td class="${x.bersih < 0 ? "ralat" : ""}">${duit(x.bersih)}</td></tr>`; }).join("")}</table></div>

    <p class="nota">${t("Sales dikira daripada pesanan yang sudah dibayar.", "Sales come from orders marked as paid.")} <a href="#admin-order">${t("Rekod pesanan", "Record orders")} →</a></p>

    <h2>${t("Rekod belian / perbelanjaan", "Record a purchase / expense")}</h2>
    <form id="kewBeli" class="kad">
      <label>${t("Tarikh", "Date")}<input type="date" name="tarikh" value="${kini}"></label>
      <label>${t("Jenis", "Type")}<select name="jenis"><option value="barang">${t("Pembelian barang (stok/bahan)", "Stock / materials")}</option><option value="lain">${t("Perbelanjaan lain (iklan, elektrik...)", "Other expense (ads, utilities...)")}</option></select></label>
      <label>${t("Nama barang", "Description")}<input name="nama"></label>
      <div class="dua"><label>${t("Kuantiti", "Quantity")}<input name="qty" inputmode="decimal" value="1"></label><label>${t("Harga seunit (RM)", "Unit price (RM)")}<input name="harga" inputmode="decimal"></label></div>
      <button class="btn penuh">${t("Simpan", "Save")}</button>
    </form>
    <p class="nota">${t("Jangan isi bahan bunga sebagai perbelanjaan lain, supaya kos tidak dikira dua kali.", "Do not record flower materials as other expenses, or the cost is counted twice.")}</p>

    <h2>${t("Belian & perbelanjaan bulan ini", "This month's purchases & expenses")}</h2>
    <div class="kad">${kew.belian.filter(x => x.tarikh.startsWith(kewBulan)).map(x => rekod("belian", x, `${esc(x.nama)} x${x.qty}`, x.jumlah)).join("") || "-"}</div>

    <h2>${t("Harga kos setiap item", "Cost price of each item")}</h2>
    <input id="kewCari" type="search" placeholder="${t("Cari kod atau nama", "Search code or name")}" value="${esc(kewCari)}">
    <div id="senaraiKos"></div>

    <h2>Backup</h2>
    <p class="nota ralat">${t("Backup (pesanan + kewangan) dienkripsi dengan password anda. Jangan upload ke GitHub.", "The backup (orders + finance) is encrypted with your password. Do not upload it to GitHub.")}</p>
    <button class="btn penuh" type="button" data-k="backup">${t("Muat turun backup", "Download backup")}</button>
    </div>`;
}

const semulaKew = () => { const y = scrollY; $("#halaman").innerHTML = kewangan(); lukisKos(); scrollTo(0, y); };
const barisItem = (kod, qty, harga, kos) => {
  const p = [...TETAPAN.produk, ...stokAsal].find(x => x.kod.toLowerCase() === kod.toLowerCase());
  const k = p ? kew.kos[p.kod] ?? null : kos;
  return { kod: p ? p.kod : "CUSTOM", nama: p ? p.nama : kod, qty, harga: harga ?? (p ? p.harga : null), kos: k };
};
// Medan item dalam borang jualan -> satu baris. Pulangkan false jika tidak sah.
function ambilBaris(f) {
  const kod = f.elements.kod.value.trim();
  if (!kod) return true;
  const angka = n => f.elements[n].value.trim() === "" ? null : nombor(f.elements[n].value);
  const i = barisItem(kod, angka("qty"), angka("harga"), angka("kos"));
  if (!(i.qty > 0) || !(i.harga >= 0) || i.harga === null || (i.kos !== null && !(i.kos >= 0))) { alert(t("Semak kuantiti, harga dan kos. Item custom perlu harga.", "Check quantity, price and cost. Custom items need a price.")); return false; }
  barisJual.push(i);
  f.elements.kod.value = f.elements.harga.value = f.elements.kos.value = ""; f.elements.qty.value = 1;
  lukisBarisJual();
  return true;
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-k]");
  if (!b) return;
  const { k } = b.dataset;
  if (k === "buangbaris") { barisJual.splice(Number(b.dataset.n), 1); lukisBarisJual(); }
  if (k === "padam" && confirm(t("Padam rekod ini?", "Delete this record?"))) {
    kew[b.dataset.jenisrekod] = kew[b.dataset.jenisrekod].filter(x => x.id !== b.dataset.id); kew.padam = { ...kew.padam, [b.dataset.id]: Date.now() }; simpanKew(); semulaKew();
  }
  if (k === "backup") antrian.then(() => muatTurun(`backup-fapg-${isoTarikh(new Date())}.json`, localStorage.getItem("fa_peti")));
});

document.addEventListener("input", e => {
  if (e.target.id === "kewCari") { kewCari = e.target.value.trim(); lukisKos(); }
});

document.addEventListener("change", e => {
  const el = e.target;
  if (el.id === "kewBulan") { kewBulan = el.value; semulaKew(); }
  if (el.dataset.kos) {
    const v = el.value.trim();
    if (v !== "" && !(nombor(v) >= 0)) { alert(t("Masukkan nombor sahaja.", "Numbers only.")); return lukisKos(); }
    if (v === "") delete kew.kos[el.dataset.kos]; else kew.kos[el.dataset.kos] = nombor(v);
    kew.kosU = { ...kew.kosU, [el.dataset.kos]: Date.now() };
    simpanKew();
    el.closest(".kad").querySelector("small").textContent = (() => {
      const p = cariItem(el.dataset.kos) || drafStok.data.find(x => x.kod === el.dataset.kos) || { harga: 0 };
      return `${t("Harga jual", "Selling price")}: ${rm(p.harga)}${v !== "" ? ` · ${t("Untung seunit", "Profit per unit")}: ${duit(p.harga - nombor(v))}` : ""}`;
    })();
  }
});

document.addEventListener("submit", e => {
  const f = e.target;
  if (f.id === "kewBeli") {
    const v = Object.fromEntries(new FormData(f)), qty = nombor(v.qty), harga = nombor(v.harga);
    if (!v.tarikh || !v.nama.trim() || !(qty > 0) || !v.harga.trim() || !(harga >= 0)) return alert(t("Lengkapkan tarikh, nama, kuantiti dan harga.", "Enter date, description, quantity and price."));
    kew.belian.push({ id: idBaru(), tarikh: v.tarikh, jenis: v.jenis, nama: v.nama.trim(), qty, jumlah: qty * harga, u: Date.now() });
    kewBulan = v.tarikh.slice(0, 7); simpanKew(); semulaKew();
  }
});

document.addEventListener("change", e => {
  const n = e.target.dataset?.hargabaris;
  if (n === undefined) return;
  const v = e.target.value.trim() === "" ? NaN : nombor(e.target.value);
  if (v >= 0) barisJual[n].harga = v;
  else { e.target.value = barisJual[n].harga; alert(t("Harga mesti nombor.", "Price must be a number.")); }
});
