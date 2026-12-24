// Halaman Product, kategori kos Flower/Bouquet, kos seunit automatik, susunan nombor dan graf.
(() => {
  const susun = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  const semuaProduk = () => [...drafStok.data, ...TETAPAN.produk].sort((a, b) => susun(a.kod, b.kod));
  document.head.insertAdjacentHTML("beforeend", `<style>.graf{display:flex;gap:6px;align-items:flex-end;height:150px}.graf>div{flex:1;text-align:center;font-size:11px}.graf i{display:inline-block;width:40%;background:#d9668a;vertical-align:bottom}.graf i+i{background:#2b2226}</style>`);

  const alertAsal = window.alert;
  window.alert = m => alertAsal(/GitHub/.test(m) ? t("Ditambah. Disimpan terus ke website.", "Added. Saved straight to the website.") : m);

  // Kos seunit ikut kalkulator (kiraan terbaharu menang)
  function kemasKos() {
    if (!dibuka()) return;
    let ubah = false;
    for (const k of [...(kew.kiraan || [])].sort((a, b) => a.u - b.u)) {
      if (!k.kodProduk) continue;
      const p = semuaProduk().find(p => p.kod.toLowerCase() === k.kodProduk.toLowerCase()), r = jumlahKira(k, new Set([k.id]));
      if (!p || r.hilang) continue;
      const kos = +r.kos.toFixed(2);
      if (kew.kos[p.kod] !== kos) { kew.kos[p.kod] = kos; kew.kosU = { ...kew.kosU, [p.kod]: Date.now() }; ubah = true; }
    }
    if (ubah) simpanPeti();
  }
  setInterval(kemasKos, 2000);

  const ringkasanAsal = ringkasanAdmin;
  ringkasanAdmin = function () {
    const kini = new Date();
    const data = [5, 4, 3, 2, 1, 0].map(n => { const b = isoTarikh(new Date(kini.getFullYear(), kini.getMonth() - n, 1)).slice(0, 7), r = ringkasBulan(b); return { b, s: r.sales, k: r.kosJual }; });
    const maks = Math.max(1, ...data.flatMap(d => [d.s, d.k]));
    return `${ringkasanAsal()}<div class="kad"><b>${t("Sales (merah jambu) dan costing (gelap), 6 bulan", "Sales (pink) and costing (dark), 6 months")}</b>
      <div class="graf">${data.map(d => `<div><i style="height:${d.s / maks * 120}px"></i><i style="height:${d.k / maks * 120}px"></i><br>${d.b.slice(5)}/${d.b.slice(2, 4)}</div>`).join("")}</div>
      ${data.map(d => `<small>${d.b}: ${rm(d.s)} / ${rm(d.k)}</small><br>`).join("")}</div>`;
  };

  halamanKira = function () {
    const bahagian = (jenis, tajuk) => {
      const list = (kew.kiraan || []).filter(k => (k.jenis === "bunga") === (jenis === "bunga")).sort((a, b) => susun(a.kodProduk || a.nama, b.kodProduk || b.nama));
      return `<h2>${tajuk} (${list.length})</h2><button type="button" class="btn putih penuh" data-m="baru" data-jenis="${jenis}">+ ${tajuk}</button>
        ${list.map(k => { const r = jumlahKira(k, new Set([k.id])); return `<div class="kad"><b>${k.kodProduk ? esc(k.kodProduk) + " · " : ""}${esc(k.nama)}</b>${r.hilang ? " ⚠️" : ""}<p>${t("Kos", "Cost")}: <b>${rm(r.kos)}</b> · ${t("Cadangan", "Suggested")}: ${rm(r.cadangan)}</p>
          <button type="button" class="ikon" data-m="editkira" data-id="${k.id}">✏️ Edit</button> <button type="button" class="ikon" data-m="salinkira" data-id="${k.id}">⧉</button> <button type="button" class="ikon" data-m="padamkira" data-id="${k.id}">🗑️</button></div>`; }).join("")}`;
    };
    return `<div class="sempit"><h1>${t("Kalkulator Kos", "Costing Calculator")}</h1>${edKira ? editorKira() : ""}${bahagian("bunga", "Flower")}${bahagian("bouquet", "Bouquet")}</div>`;
  };

  // Halaman Product
  let cari = "";
  const senaraiDari = s => s === "stok" ? drafStok.data : draf.data.produk;
  const simpanSumber = s => s === "stok" ? simpanDraf("fa_drafstok", drafStok) : simpanDraf("fa_draf", draf);
  function halamanProduk() {
    const medanP = (s, i, k, label, v, mode = "text") => `<label>${label}<input data-ps="${s}" data-i="${i}" data-pk="${k}" inputmode="${mode}" value="${esc(v ?? "")}"></label>`;
    const kumpulan = (s, tajuk) => `<h2>${tajuk} (${senaraiDari(s).length})</h2>` + senaraiDari(s).map((p, i) => ({ p, i })).sort((a, b) => susun(a.p.kod, b.p.kod)).map(({ p, i }) => `<div class="kad produkAdmin" data-cari="${esc(`${p.kod} ${p.nama} ${p.kat}`.toLowerCase())}">
      <b>${esc(p.kod)}</b> · ${t("Kos seunit", "Unit cost")}: ${kew.kos[p.kod] === undefined ? "-" : rm(kew.kos[p.kod])}${gambar(p)}
      ${medanP(s, i, "nama", t("Nama", "Name"), p.nama)}<div class="dua">${medanP(s, i, "harga", t("Harga (RM)", "Price (RM)"), p.harga, "decimal")}${s === "stok" ? medanP(s, i, "stok", t("Stok", "Stock"), p.stok, "numeric") : medanP(s, i, "kat", t("Kategori", "Category"), p.kat)}</div>
      ${medanP(s, i, "info", t("Penerangan", "Description"), p.info)}
      <label>${t("Tukar gambar", "Change photo")}<input type="file" accept="image/*" data-pf="${s}" data-i="${i}"></label>
      <button type="button" class="ikon" data-pp="${s}" data-i="${i}">🗑️ ${t("Padam", "Delete")}</button></div>`).join("");
    return `<div class="sempit"><h1>Product</h1><p><a class="ikon" href="#admin">+ ${t("Tambah item (di Shop)", "Add item (in Shop)")}</a></p>
      <input type="search" id="cariProduk" placeholder="${t("Cari kod atau nama", "Search code or name")}" value="${esc(cari)}">
      ${kumpulan("stok", "Ready stock")}${kumpulan("produk", "Pre-order")}</div>`;
  }
  const tapis = () => document.querySelectorAll(".produkAdmin").forEach(el => { el.hidden = !el.dataset.cari.includes(cari); });
  document.addEventListener("input", e => { if (e.target.id === "cariProduk") { cari = e.target.value.toLowerCase(); tapis(); } });
  document.addEventListener("change", async e => {
    const el = e.target, { ps, pf, pk, i } = el.dataset;
    if (!dibuka() || !(ps || pf)) return;
    const s = ps || pf, p = senaraiDari(s)[i];
    if (pf) {
      if (!el.files[0]) return;
      try { p.gambar = await kecilkan(el.files[0], 700); } catch { return tidakBoleh(); }
      simpanSumber(s); return semulaAdmin();
    }
    let v = el.value.trim();
    if (pk === "harga") v = v === "" ? NaN : nombor(v);
    if (pk === "stok") v = v === "" ? NaN : Number(v);
    if ((pk === "harga" && !(v >= 0)) || (pk === "stok" && !(Number.isInteger(v) && v >= 0)) || (["nama", "kat"].includes(pk) && !v)) { el.value = p[pk] ?? ""; return alert(t("Nilai tidak sah.", "Invalid value.")); }
    p[pk] = v; simpanSumber(s);
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-pp]");
    if (!b || !dibuka()) return;
    const s = b.dataset.pp, list = senaraiDari(s);
    if (!confirm(`${t("Padam item ini?", "Delete this item?")} ${list[b.dataset.i].nama}`)) return;
    list.splice(b.dataset.i, 1); simpanSumber(s); semulaAdmin();
  });

  // Susun dropdown ikut nombor: 1, 2, 3 ... 10
  function susunDropdown() {
    document.querySelectorAll("#halaman datalist, #halaman select").forEach(el => {
      const pilihan = [...el.querySelectorAll(":scope > option")].filter(o => o.value !== "");
      const teks = o => o.textContent.trim() || o.value;
      if (el.tagName === "SELECT" && pilihan.filter(o => /^[A-Za-z]{1,3}-?\d/.test(teks(o))).length < 2 && !/kat/i.test(el.name + el.id)) return;
      const dipilih = el.value;
      pilihan.sort((a, b) => susun(a.value && el.tagName === "DATALIST" ? a.value : teks(a), b.value && el.tagName === "DATALIST" ? b.value : teks(b))).forEach(o => el.append(o));
      if (el.tagName === "SELECT") el.value = dipilih;
    });
  }
  // Kod produk dalam kalkulator: pilih daripada semua kod
  function pilihKod() {
    const el = $('input[data-k-kira="kodProduk"]');
    if (!el) return;
    el.outerHTML = `<select data-k-kira="kodProduk"><option value="">${t("Tiada", "None")}</option>${semuaProduk().map(p => `<option value="${esc(p.kod)}" ${p.kod.toLowerCase() === el.value.toLowerCase() ? "selected" : ""}>${esc(p.kod)} · ${esc(p.nama)}</option>`).join("")}</select>`;
  }

  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (!location.hash.startsWith("#admin") || !dibuka()) return;
    if (location.hash === "#admin-produk") $("#halaman").innerHTML = barAdmin() + halamanProduk();
    $('#halaman .pilihan a[href="#admin-tempahan"]')?.insertAdjacentHTML("afterend", `<a class="ikon" href="#admin-produk">Product</a>`);
    tapis();
  };
  new MutationObserver(() => { if (!location.hash.startsWith("#admin")) return; pilihKod(); obs(); }).observe($("#halaman"), { childList: true, subtree: true });
  let menunggu;
  function obs() { if (menunggu) return; menunggu = setTimeout(() => { susunDropdown(); setTimeout(() => { menunggu = null; }, 100); }, 0); }
})();
