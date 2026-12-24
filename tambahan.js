// Halaman Product, kategori kos Flower/Bouquet, kos seunit automatik, susunan nombor dan graf.
(() => {
  const susun = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  const semuaProduk = () => [...drafStok.data, ...TETAPAN.produk].sort((a, b) => susun(a.kod, b.kod));
  document.head.insertAdjacentHTML("beforeend", `<style>.graf{display:flex;gap:6px;align-items:flex-end;height:150px}.graf>div{flex:1;text-align:center;font-size:11px}.graf i{display:inline-block;width:40%;background:#d9668a;vertical-align:bottom}.graf i+i{background:#2b2226}</style>`);

  const alertAsal = window.alert;
  window.alert = m => alertAsal(/GitHub/.test(m) ? t("Ditambah. Disimpan terus ke website.", "Added. Saved straight to the website.") : m);

  const sama = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  function kodKira(k) {
    if (k.kodProduk) return k.kodProduk === "-" ? "" : k.kodProduk;
    const perkataan = k.nama.toLowerCase().split(/[^a-z0-9-]+/), ada = semuaProduk().filter(p => perkataan.includes(p.kod.toLowerCase()));
    return ada.length === 1 ? ada[0].kod : "";
  }
  const kiraProduk = kod => [...(kew.kiraan || [])].sort((a, b) => b.u - a.u).find(k => sama(kodKira(k), kod));

  // Kos seunit ikut kalkulator (kiraan terbaharu menang)
  function kemasKos() {
    if (!dibuka()) return;
    let ubah = false;
    for (const k of [...(kew.kiraan || [])].sort((a, b) => a.u - b.u)) {
      const kod = kodKira(k), p = kod && semuaProduk().find(p => sama(p.kod, kod)), r = jumlahKira(k, new Set([k.id]));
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

  // Kategori costing: admin tentukan sendiri
  let tapisKat = "*", urusKat = false;
  const katKos = () => kew.tetapan?.katKos || ["Flower", "Bouquet"];
  const simpanKat = senarai => { kew.tetapan = { ...kew.tetapan, katKos: senarai, u: Date.now() }; simpanPeti(); };
  const pilihanKat = k => `<option value="">${t("Tiada kategori", "No category")}</option>` + [...katKos()].sort(susun).map(x => `<option ${x === k ? "selected" : ""}>${esc(x)}</option>`).join("");
  halamanKira = function () {
    const kat = k => katKos().includes(k.kategori) ? k.kategori : "";
    const chip = (v, label) => `<button type="button" class="${tapisKat === v ? "btn" : "ikon"}" data-kk="tapis" data-v="${esc(v)}">${esc(label)}</button>`;
    const list = (kew.kiraan || []).filter(k => tapisKat === "*" || kat(k) === tapisKat).sort((a, b) => susun(kodKira(a) || a.nama, kodKira(b) || b.nama));
    const editor = edKira ? editorKira().replace('<div id="jumlahKos">', `<label>${t("Kategori", "Category")}<select data-kk="edkat">${pilihanKat(edKira.kategori)}</select></label>
      <label><input type="checkbox" data-kk="komponen" ${edKira.jenis === "bunga" ? "checked" : ""}>${t("Boleh digunakan dalam costing lain (contoh: sekuntum bunga)", "Can be used inside other costings (e.g. a single flower)")}</label><div id="jumlahKos">`) : "";
    return `<div class="sempit"><h1>${t("Kalkulator Kos", "Costing Calculator")}</h1>
      <div class="pilih2"><button type="button" class="btn putih" data-m="baru" data-jenis="bouquet">+ ${t("Costing baharu", "New costing")}</button><button type="button" class="btn putih" data-kk="urus">🏷️ Category</button></div>
      ${urusKat ? `<div class="kad">${katKos().map((x, i) => `<div class="pilihan"><input data-kk="nama" data-i="${i}" value="${esc(x)}"><button type="button" class="ikon" data-kk="buang" data-i="${i}">🗑️</button></div>`).join("")}
        <label>${t("Kategori baharu (tekan Enter atau klik di luar)", "New category (press Enter or click outside)")}<input data-kk="tambah"></label></div>` : ""}
      ${editor}
      <div class="pilihan">${chip("*", t("Semua", "All"))}${[...katKos()].sort(susun).map(x => chip(x, x)).join("")}${chip("", t("Tiada kategori", "No category"))}</div>
      ${list.map(k => { const r = jumlahKira(k, new Set([k.id])); return `<div class="kad"><b>${kodKira(k) ? esc(kodKira(k)) + " · " : ""}${esc(k.nama)}</b>${r.hilang ? " ⚠️" : ""}<p>${t("Kos", "Cost")}: <b>${rm(r.kos)}</b> · ${t("Cadangan", "Suggested")}: ${rm(r.cadangan)}</p>
        <label>${t("Kategori", "Category")}<select data-kk="kad" data-id="${k.id}">${pilihanKat(k.kategori)}</select></label>
        <button type="button" class="ikon" data-m="editkira" data-id="${k.id}">✏️ Edit</button> <button type="button" class="ikon" data-m="salinkira" data-id="${k.id}">⧉</button> <button type="button" class="ikon" data-m="padamkira" data-id="${k.id}">🗑️</button></div>`; }).join("")}</div>`;
  };
  const tukarKatKiraan = (lama, baru) => (kew.kiraan || []).forEach(k => { if (k.kategori === lama) { k.kategori = baru; k.u = Date.now(); } });
  document.addEventListener("click", e => {
    const b = e.target.closest("button[data-kk]");
    if (!b || !dibuka()) return;
    const { kk, v, i } = b.dataset;
    if (kk === "tapis") tapisKat = v;
    if (kk === "urus") urusKat = !urusKat;
    if (kk === "buang") {
      const x = katKos()[i];
      if (!confirm(`${t("Padam kategori ini? Item tidak dipadam.", "Delete this category? Items are kept.")} ${x}`)) return;
      tukarKatKiraan(x, ""); simpanKat(katKos().filter(k => k !== x)); tapisKat = "*";
    }
    semulaKos();
  });
  document.addEventListener("change", e => {
    const el = e.target, { kk, i, id } = el.dataset;
    if (!kk || !dibuka()) return;
    const v = el.type === "checkbox" ? el.checked : el.value.trim();
    if (kk === "edkat") { edKira.kategori = v; return; }
    if (kk === "komponen") edKira.jenis = v ? "bunga" : "bouquet";
    if (kk === "kad") { const k = cariKiraan(id); k.kategori = v; k.u = Date.now(); simpanPeti(); }
    if (kk === "tambah") { if (!v || katKos().includes(v)) return; simpanKat([...katKos(), v]); }
    if (kk === "nama") {
      const lama = katKos()[i];
      if (!v || katKos().includes(v)) { el.value = lama; return; }
      tukarKatKiraan(lama, v); simpanKat(katKos().map(k => k === lama ? v : k)); if (tapisKat === lama) tapisKat = v;
    }
    semulaKos();
  });

  // Halaman Product
  let cari = "";
  const senaraiDari = s => s === "stok" ? drafStok.data : draf.data.produk;
  const simpanSumber = s => s === "stok" ? simpanDraf("fa_drafstok", drafStok) : simpanDraf("fa_draf", draf);
  function halamanProduk() {
    const medanP = (s, i, k, label, v, mode = "text") => `<label>${label}<input data-ps="${s}" data-i="${i}" data-pk="${k}" inputmode="${mode}" value="${esc(v ?? "")}"></label>`;
    const awalan = p => (String(p.kod).match(/^[A-Za-z]+/)?.[0] || "#").toUpperCase();
    const semua = ["stok", "produk"].flatMap(s => senaraiDari(s).map((p, i) => ({ s, p, i }))).sort((a, b) => susun(a.p.kod, b.p.kod));
    const kad = ({ s, p, i }) => {
      const pautan = kiraProduk(p.kod);
      return `<div class="kad produkAdmin" data-cari="${esc(`${p.kod} ${p.nama} ${p.kat}`.toLowerCase())}"><b>${esc(p.kod)}</b> · ${s === "stok" ? "Ready stock" : "Pre-order"}${gambar(p)}
        <label>Costing<select data-kos="pautan" data-kod="${esc(p.kod)}"><option value="">${t("Tiada", "None")}</option>${[...(kew.kiraan || [])].sort((a, b) => susun(a.nama, b.nama)).map(k => `<option value="${k.id}" ${k === pautan ? "selected" : ""}>${esc(k.nama)}</option>`).join("")}</select></label>
        <label>${t("Kos seunit (RM)", "Unit cost (RM)")}<input data-kos="nilai" data-kod="${esc(p.kod)}" inputmode="decimal" value="${kew.kos[p.kod] ?? ""}" ${pautan ? "readonly" : ""}></label>
        ${pautan && jumlahKira(pautan, new Set([pautan.id])).hilang ? `<p class="ralat">⚠️ ${t("Costing ini ada bahan yang hilang. Edit dahulu.", "This costing has a missing material. Edit it first.")}</p>` : ""}
        ${medanP(s, i, "nama", t("Nama", "Name"), p.nama)}<div class="dua">${medanP(s, i, "harga", t("Harga (RM)", "Price (RM)"), p.harga, "decimal")}${s === "stok" ? medanP(s, i, "stok", t("Stok", "Stock"), p.stok, "numeric") : medanP(s, i, "kat", t("Kategori", "Category"), p.kat)}</div>
        ${medanP(s, i, "info", t("Penerangan", "Description"), p.info)}
        <label>${t("Tukar gambar", "Change photo")}<input type="file" accept="image/*" data-pf="${s}" data-i="${i}"></label>
        <button type="button" class="ikon" data-pp="${s}" data-i="${i}">🗑️ ${t("Padam", "Delete")}</button></div>`;
    };
    const kod = [...new Set(semua.map(x => awalan(x.p)))];
    return `<div class="sempit"><h1>Product</h1><p><a class="ikon" href="#admin">+ ${t("Tambah item (di Shop)", "Add item (in Shop)")}</a></p>
      <input type="search" id="cariProduk" placeholder="${t("Cari kod atau nama", "Search code or name")}" value="${esc(cari)}">
      ${kod.map(a => { const l = semua.filter(x => awalan(x.p) === a); return `<details class="kumpulan" open><summary><b>Code ${esc(a)} (${l.length})</b></summary>${l.map(kad).join("")}</details>`; }).join("")}</div>`;
  }
  document.addEventListener("change", e => {
    const el = e.target, { kos, kod } = el.dataset;
    if (!kos || !dibuka()) return;
    if (kos === "pautan") {
      (kew.kiraan || []).forEach(k => { if (sama(kodKira(k), kod) && k.id !== el.value) { k.kodProduk = "-"; k.u = Date.now(); } });
      const k = cariKiraan(el.value);
      if (k) { k.kodProduk = kod; k.u = Date.now(); }
      simpanPeti(); kemasKos(); return semulaAdmin();
    }
    if (el.readOnly) return;
    const v = el.value.trim(), n = nombor(v);
    if (v && !(n >= 0)) { el.value = kew.kos[kod] ?? ""; return; }
    if (v) kew.kos[kod] = n; else delete kew.kos[kod];
    kew.kosU = { ...kew.kosU, [kod]: Date.now() }; simpanPeti();
  });
  const tapis = () => { document.querySelectorAll(".produkAdmin").forEach(el => { el.hidden = !el.dataset.cari.includes(cari); }); document.querySelectorAll(".kumpulan").forEach(g => { g.hidden = !g.querySelector(".produkAdmin:not([hidden])"); }); };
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
