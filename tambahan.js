// Halaman Product, kategori kos Flower/Bouquet, kos seunit automatik, susunan nombor dan graf.
(() => {
  const susun = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  const semuaProduk = () => [...drafStok.data, ...TETAPAN.produk].sort((a, b) => susun(a.kod, b.kod));
  document.head.insertAdjacentHTML("beforeend", `<style>.graf{display:flex;gap:6px;align-items:flex-end;height:150px}.graf>div{flex:1;text-align:center;font-size:11px}.graf i{display:inline-block;width:40%;background:#d9668a;vertical-align:bottom}.graf i+i{background:#2b2226}</style>`);

  const alertAsal = window.alert;
  window.alert = m => alertAsal(/Storan penuh|Storage is full/.test(m) ? t("Storan penuh. Perubahan ini TIDAK disimpan. Buang beberapa gambar dahulu.", "Storage is full. This change was NOT saved. Remove some photos first.") : /GitHub/.test(m) ? t("Ditambah. Disimpan terus ke website.", "Added. Saved straight to the website.") : m);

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

  // Carian kod dalam kalkulator
  let cariKos = "", bukaCari = false;
  const padanKos = (kod, nama) => !cariKos || kod.startsWith(cariKos) || nama.includes(cariKos);
  document.addEventListener("click", e => {
    if (!e.target.closest("[data-carikos]")) return;
    const el = $("#cariKos");
    bukaCari = el.hidden; el.hidden = !bukaCari;
    if (bukaCari) return el.focus();
    el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  document.addEventListener("input", e => {
    if (e.target.id !== "cariKos") return;
    cariKos = e.target.value.trim().toLowerCase();
    document.querySelectorAll(".kadKira").forEach(k => { k.hidden = !padanKos(k.dataset.kod, k.dataset.cari); });
  });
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
      <div class="pilih2" style="grid-template-columns:repeat(3,1fr)"><button type="button" class="btn putih" data-m="baru" data-jenis="bouquet">+ ${t("Costing baharu", "New costing")}</button><button type="button" class="btn putih" data-kk="urus">🏷️ Category</button><button type="button" class="btn putih" data-carikos>🔍 ${t("Cari kod", "Search")}</button></div>
      <input type="search" id="cariKos" placeholder="${t("Taip kod atau nama, contoh: F1", "Type a code or name, e.g. F1")}" value="${esc(cariKos)}" ${bukaCari ? "" : "hidden"}>
      <label>${t("Utiliti / elektrik lalai (%) untuk semua costing", "Default utilities / electricity (%) for all costings")}<input data-util-lalai inputmode="decimal" value="${kew.tetapan?.utiliti || 0}"></label>
      ${urusKat ? `<div class="kad">${katKos().map((x, i) => `<div class="pilihan"><input data-kk="nama" data-i="${i}" value="${esc(x)}"><button type="button" class="ikon" data-kk="buang" data-i="${i}">🗑️</button></div>`).join("")}
        <label>${t("Kategori baharu (tekan Enter atau klik di luar)", "New category (press Enter or click outside)")}<input data-kk="tambah"></label></div>` : ""}
      ${editor}
      <div class="pilihan">${chip("*", t("Semua", "All"))}${[...katKos()].sort(susun).map(x => chip(x, x)).join("")}${chip("", t("Tiada kategori", "No category"))}</div>
      ${list.map(k => { const r = jumlahKira(k, new Set([k.id])); return `<div class="kad kadKira" data-kod="${esc(kodKira(k).toLowerCase())}" data-cari="${esc(k.nama.toLowerCase())}" ${padanKos(kodKira(k).toLowerCase(), k.nama.toLowerCase()) ? "" : "hidden"}><b>${kodKira(k) && !k.nama.toLowerCase().startsWith(kodKira(k).toLowerCase()) ? esc(kodKira(k)) + " · " : ""}${esc(k.nama)}</b>${r.hilang ? " ⚠️" : ""}<p>${t("Kos", "Cost")}: <b>${rm(r.kos)}</b> · ${t("Cadangan", "Suggested")}: ${rm(r.cadangan)}</p>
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
  let cari = "", kodPilih = "";
  const awalan = p => (String(p.kod).match(/^[A-Za-z]+/)?.[0] || "#").toUpperCase();
  const semuaBaris = () => ["stok", "produk"].flatMap(s => senaraiDari(s).map((p, i) => ({ s, p, i }))).sort((a, b) => susun(a.p.kod, b.p.kod));
  const medanStok = (s, p) => s === "stok" ? "stok" : "baki";
  // Kuantiti stok dan warna
  function blokStok(s, p, i) {
    const w = p.warna || [], d = `data-s="${s}" data-i="${i}"`;
    return `<label>${t("Kuantiti stok tinggal", "Stock left")}<input data-w="jumlah" ${d} inputmode="numeric" value="${p[medanStok(s)] ?? ""}" ${w.length ? "readonly" : ""}></label>
      ${w.map((x, j) => `<div class="pilihan"><b>${esc(x.n)}</b><input data-w="qty" ${d} data-j="${j}" inputmode="numeric" value="${x.q}" aria-label="${esc(x.n)}"><button type="button" class="ikon" data-w="buang" ${d} data-j="${j}">✕</button></div>`).join("")}
      <label>${t("Tambah warna", "Add colour")}<select data-w="tambah" ${d}><option value="">${t("Pilih warna", "Choose a colour")}</option>${["Merah", "Pink", "Baby Pink", "Putih", "Ungu", "Lilac", "Biru", "Baby Blue", "Kuning", "Oren", "Hijau", "Peach", "Cream", "Coklat", "Hitam", "Campur"].map(c => `<option>${c}</option>`).join("")}<option value="*">${t("Warna lain...", "Other colour...")}</option></select></label>`;
  }
  const chipKod = () => `<div class="pilihan">${["*", ...new Set(semuaBaris().map(x => awalan(x.p)))].map(a => `<button type="button" class="${kodPilih === a ? "btn" : "ikon"}" data-kod-pilih="${a}">${a === "*" ? t("Semua", "All") : a}</button>`).join("")}</div>
    <input type="search" id="cariProduk" placeholder="${t("Cari kod atau nama", "Search code or name")}" value="${esc(cari)}">`;
  const pilihAwal = () => { if (!kodPilih) kodPilih = semuaBaris()[0] ? awalan(semuaBaris()[0].p) : "*"; };
  const senaraiDari = s => s === "stok" ? drafStok.data : draf.data.produk;
  const simpanSumber = s => s === "stok" ? simpanDraf("fa_drafstok", drafStok) : simpanDraf("fa_draf", draf);
  function halamanProduk() {
    const medanP = (s, i, k, label, v, mode = "text") => `<label>${label}<input data-ps="${s}" data-i="${i}" data-pk="${k}" inputmode="${mode}" value="${esc(v ?? "")}"></label>`;
    const awalan = p => (String(p.kod).match(/^[A-Za-z]+/)?.[0] || "#").toUpperCase();
    const semua = ["stok", "produk"].flatMap(s => senaraiDari(s).map((p, i) => ({ s, p, i }))).sort((a, b) => susun(a.p.kod, b.p.kod));
    const kad = ({ s, p, i }) => {
      const pautan = kiraProduk(p.kod);
      return `<div class="kad produkAdmin" data-awalan="${awalan(p)}" data-cari="${esc(`${p.kod} ${p.nama} ${p.kat}`.toLowerCase())}"><b>${esc(p.kod)}</b> · ${s === "stok" ? "Ready stock" : "Pre-order"}
        <p><button type="button" class="${p.sorok ? "btn putih" : "btn"} penuh" data-nampak="${s}" data-i="${i}">${p.sorok ? `🚫 ${t("Tidak kelihatan kepada customer", "Not visible to customer")}` : `👁️ ${t("Kelihatan kepada customer", "Visible to customer")}`}</button></p>${gambar(p)}
        <label>${t("Costing (kos seunit)", "Costing (unit cost)")}<select data-kos="pautan" data-kod="${esc(p.kod)}"><option value="">${kew.kos[p.kod] === undefined ? t("Belum ada costing", "No costing yet") : `${t("Kos lama", "Old cost")}: ${rm(kew.kos[p.kod])}`}</option>${[...(kew.kiraan || [])].sort((a, b) => susun(a.nama, b.nama)).map(k => `<option value="${k.id}" ${k === pautan ? "selected" : ""}>${esc(k.nama)} · ${rm(jumlahKira(k, new Set([k.id])).kos)}</option>`).join("")}</select></label>
        ${pautan ? `<p>${t("Harga cadangan", "Suggested price")}: <b>${rm(jumlahKira(pautan, new Set([pautan.id])).cadangan)}</b> <button type="button" class="ikon" data-guna-harga="${s}" data-i="${i}" data-harga="${jumlahKira(pautan, new Set([pautan.id])).cadangan.toFixed(2)}">${t("Guna harga ini", "Use this price")}</button></p>` : ""}
        ${pautan ? "" : `<p><a class="ikon" href="#admin-kos">+ ${t("Buat costing di Kalkulator", "Create it in the Calculator")}</a></p>`}
        ${pautan && jumlahKira(pautan, new Set([pautan.id])).hilang ? `<p class="ralat">⚠️ ${t("Costing ini ada bahan yang hilang. Edit dahulu.", "This costing has a missing material. Edit it first.")}</p>` : ""}
        ${medanP(s, i, "nama", t("Nama", "Name"), p.nama)}<div class="dua">${medanP(s, i, "harga", t("Harga (RM)", "Price (RM)"), p.harga, "decimal")}${medanP(s, i, "kat", t("Kategori", "Category"), p.kat)}</div>${blokStok(s, p, i)}
        ${medanP(s, i, "info", t("Penerangan", "Description"), p.info)}
        <label>${t("Tukar gambar utama", "Change main photo")}<input type="file" accept="image/*" data-pf="${s}" data-i="${i}"></label>
        <div class="galeri">${(p.tambahan || []).map((r, n) => `<div><img class="gambar" src="${esc(srcGambar(r))}" alt="" loading="lazy"><button type="button" class="ikon" data-gbuang="${s}" data-i="${i}" data-n="${n}" aria-label="${t("Buang gambar", "Remove photo")}">✕</button></div>`).join("")}</div>
        <label>${t("Tambah gambar lain (boleh pilih banyak)", "Add more photos (select several)")}<input type="file" accept="image/*" multiple data-gtambah="${s}" data-i="${i}"></label>
        <button type="button" class="ikon" data-pp="${s}" data-i="${i}">🗑️ ${t("Padam", "Delete")}</button></div>`;
    };
    pilihAwal();
    return `<div class="sempit"><h1>Product</h1>${borangTambah()}${chipKod()}${semua.map(kad).join("")}</div>`;
  }
  // Borang tambah item (dipindahkan dari Kedai)
  let borangBuka = "";
  function borangTambah() {
    const sementara = document.createElement("div");
    sementara.innerHTML = admin();
    const butang = (id, label) => `<button type="button" class="btn ${borangBuka === id ? "" : "putih"}" data-borang="${id}">+ ${label}</button>`;
    return `<div class="pilih2">${butang("baharu", "Pre-order")}${butang("stokBaru", "Ready stock")}</div>
      <div class="borangProduk">${["baharu", "stokBaru"].map(id => { const f = sementara.querySelector("#" + id); f.hidden = borangBuka !== id;
        if (id === "stokBaru") f.insertAdjacentHTML("afterbegin", `<label>${t("Kod item (pilihan)", "Item code (optional)")}<input name="kod" placeholder="A25"></label>`);
        f.querySelector("button.btn.penuh").insertAdjacentHTML("beforebegin", `<input type="hidden" name="sorok" value=""><button type="button" class="btn penuh" data-baru-nampak>👁️ ${t("Kelihatan kepada customer", "Visible to customer")}</button><p><small>${t("Semua medan pilihan. Tanpa harga, item disembunyikan.", "All fields are optional. Without a price, the item is hidden.")}</small></p>`);
        return f.outerHTML; }).join("")}</div>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-borang]");
    if (!b) return;
    borangBuka = borangBuka === b.dataset.borang ? "" : b.dataset.borang;
    document.querySelectorAll(".borangProduk form").forEach(f => { f.hidden = f.id !== borangBuka; });
    document.querySelectorAll("[data-borang]").forEach(x => x.classList.toggle("putih", x.dataset.borang !== borangBuka));
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-baru-nampak]");
    if (!b) return;
    const medan = b.form.elements.sorok;
    medan.value = medan.value ? "" : "1";
    b.classList.toggle("putih", !!medan.value);
    b.textContent = medan.value ? `🚫 ${t("Tidak kelihatan kepada customer", "Not visible to customer")}` : `👁️ ${t("Kelihatan kepada customer", "Visible to customer")}`;
  });
  // Selepas tambah, tunjukkan kumpulan kod item baharu itu
  document.addEventListener("submit", e => {
    if (["baharu", "stokBaru"].includes(e.target.id)) { const kod = e.target.elements.kod.value.trim(); kodPilih = kod ? awalan({ kod }) : "*"; }
    if (["baharu", "stokBaru"].includes(e.target.id)) cari = "";
  }, true);
  document.head.insertAdjacentHTML("beforeend", `<style>#baharu,h2:has(+ #baharu),#stokBaru{display:none}.borangProduk #baharu:not([hidden]),.borangProduk #stokBaru:not([hidden]){display:block}</style>`);
  function halamanStok() {
    pilihAwal();
    return `<div class="sempit"><h1>${t("Stok", "Stock")}</h1>${chipKod()}${semuaBaris().map(({ s, p, i }) => `<div class="kad produkAdmin" data-awalan="${awalan(p)}" data-cari="${esc(`${p.kod} ${p.nama} ${p.kat}`.toLowerCase())}"><b>${esc(p.kod)}</b> · ${esc(p.nama)}${blokStok(s, p, i)}</div>`).join("")}</div>`;
  }
  const tapis = () => document.querySelectorAll(".produkAdmin").forEach(el => { el.hidden = cari ? !el.dataset.cari.includes(cari) : kodPilih !== "*" && el.dataset.awalan !== kodPilih; });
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

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-kod-pilih]");
    if (b) { kodPilih = b.dataset.kodPilih; cari = ""; return semulaAdmin(); }
    const n = e.target.closest("[data-nampak]");
    if (n && dibuka()) { const p = senaraiDari(n.dataset.nampak)[n.dataset.i]; p.sorok = !p.sorok; simpanSumber(n.dataset.nampak); return semulaAdmin(); }
    const w = e.target.closest('button[data-w="buang"]');
    if (!w || !dibuka()) return;
    const { s: src, i, j } = w.dataset, p = senaraiDari(src)[i];
    if (!confirm(`${t("Buang warna ini?", "Remove this colour?")} ${p.warna[j].n}`)) return;
    p.warna.splice(j, 1); kira(src, p);
  });
  const kira = (s, p) => { if (p.warna?.length) p[medanStok(s)] = p.warna.reduce((a, x) => a + x.q, 0); simpanSumber(s); semulaAdmin(); };
  document.addEventListener("change", e => {
    const el = e.target, { w, s: src, i, j } = el.dataset;
    if (!w || !dibuka()) return;
    const p = senaraiDari(src)[i];
    if (w === "tambah") {
      const n = (el.value === "*" ? prompt(t("Nama warna", "Colour name")) || "" : el.value).trim();
      el.value = "";
      if (!n || (p.warna || []).some(x => x.n.toLowerCase() === n.toLowerCase())) return;
      // Warna pertama mengambil kuantiti sedia ada
      p.warna = [...(p.warna || []), { n, q: p.warna?.length ? 0 : p[medanStok(src)] || 0 }];
    } else {
      const q = Number(el.value.trim() || 0);
      if (!(Number.isInteger(q) && q >= 0)) { alert(t("Kuantiti mesti nombor bulat.", "Quantity must be a whole number.")); return semulaAdmin(); }
      if (w === "qty") p.warna[j].q = q; else p[medanStok(src)] = q;
    }
    kira(src, p);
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
    if (location.hash === "#admin-stokproduk") $("#halaman").innerHTML = barAdmin() + halamanStok();
    $('#halaman .pilihan a[href="#admin-tempahan"]')?.insertAdjacentHTML("afterend", `<a class="ikon" href="#admin-produk">Product</a>`);
    const h = location.hash;
    const peringatan = $('#halaman .pilihan a[href="#admin-tempahan"]');
    if (peringatan) peringatan.textContent = `🔔 ${t("Peringatan", "Reminders")}`;
    document.querySelectorAll('.nota a[href="#admin-tempahan"]').forEach(a => { a.textContent = a.textContent.replace("tempahan", "pesanan").replace("booking(s)", "order(s)"); });
    if (h === "#admin-tempahan") {
      $("#halaman h1").textContent = t("Peringatan Pesanan", "Order Reminders");
      $('#halaman a.btn[href="#admin-order"]')?.parentElement.remove();
      $("#tetapanDok")?.previousElementSibling.remove();
      $("#tetapanDok")?.remove();
    }
    if (h === "#admin-order") {
      const bekas = document.createElement("div");
      bekas.innerHTML = halamanTempahan();
      const borang = bekas.querySelector("#tetapanDok");
      $("#kewJual")?.closest(".sempit").append(borang.previousElementSibling, borang);
    }
    if (h === "#admin-bahan" || h === "#admin-stokproduk") {
      $("#halaman h1").insertAdjacentHTML("beforebegin", `<div class="pilih2"><a class="btn ${h === "#admin-bahan" ? "" : "putih"}" href="#admin-bahan">${t("Bahan mentah", "Raw materials")}</a><a class="btn ${h === "#admin-bahan" ? "putih" : ""}" href="#admin-stokproduk">${t("Stok", "Stock")}</a></div>`);
      if (h === "#admin-bahan") $("#halaman h1").textContent = t("Bahan Mentah", "Raw Materials");
    }
    tapis();
  };
  new MutationObserver(() => { if (!location.hash.startsWith("#admin")) return; pilihKod(); obs(); }).observe($("#halaman"), { childList: true, subtree: true });
  let menunggu;
  function obs() { if (menunggu) return; menunggu = setTimeout(() => { susunDropdown(); setTimeout(() => { menunggu = null; }, 100); }, 0); }
})();

// Edit pesanan terus dalam dropdown, dengan butang Save pada setiap satu
(() => {
  const idKad = k => k.querySelector('[data-o="padam"]')?.dataset.id || k.querySelector(".editOrder")?.dataset.id;
  const asal = lukisSenarai;
  lukisSenarai = function () {
    // Borang yang belum disimpan dikekalkan walaupun senarai dilukis semula
    const terbuka = [...document.querySelectorAll("#senaraiOrder details")].filter(k => k.querySelector(".editOrder"));
    asal();
    const baharu = [...document.querySelectorAll("#senaraiOrder details")];
    terbuka.forEach(k => baharu.find(b => idKad(b) === idKad(k))?.replaceWith(k));
  };
  const medan = (n, label, v, extra = "") => `<label>${label}<input name="${n}" value="${esc(v ?? "")}" ${extra}></label>`;
  const baris = (i, n) => `<div class="barisEdit" data-n="${n}"><p><b>[${esc(i.kod)}] ${esc(i.nama)}</b></p><div class="dua">${medan("qty", t("Kuantiti", "Quantity"), i.qty, 'inputmode="numeric"')}${medan("harga", t("Harga seunit", "Unit price"), i.harga, 'inputmode="decimal"')}</div><button type="button" class="ikon" data-eo="buang">✕ ${t("Buang item", "Remove item")}</button></div>`;

  function borang(j) {
    const f = document.createElement("form");
    f.className = "editOrder"; f.noValidate = true; f.dataset.id = j.id;
    f.item = j.item.map(i => ({ ...i }));
    f.innerHTML = `${medan("nama", t("Nama customer", "Customer name"), j.nama)}${medan("tel", t("No. telefon", "Phone number"), j.tel, 'type="tel"')}
      <label>${t("Alamat", "Address")}<textarea name="alamat">${esc(j.alamat || "")}</textarea></label>
      <div class="dua">${medan("tarikh", t("Tarikh order", "Order date"), j.tarikh, 'type="date"')}${medan("perlu", t("Tarikh diperlukan", "Date needed"), j.perlu, 'type="date"')}</div>
      ${medan("no", t("No. pesanan", "Order no."), j.no)}
      <div class="itemEdit">${f.item.map(baris).join("")}</div>
      <label>${t("Tambah item (kod atau nama), kemudian tekan Enter atau klik di luar", "Add item (code or name), then press Enter or click outside")}<input data-eo="tambah" list="senaraiKod"></label>
      <div class="dua">${medan("diskaun", t("Diskaun (RM)", "Discount (RM)"), j.diskaun, 'inputmode="decimal"')}${medan("pos", t("Caj pos (RM)", "Shipping (RM)"), j.pos, 'inputmode="decimal"')}</div>
      <label>Status<select name="status">${STATUS_O.map(s => `<option value="${s[0]}" ${s[0] === (j.status || "selesai") ? "selected" : ""}>${t(s[1], s[2])}</option>`).join("")}</select></label>
      ${medan("deposit", t("Deposit diterima (RM)", "Deposit received (RM)"), j.deposit, 'inputmode="decimal"')}
      <label><input type="checkbox" name="bayar" ${j.bayar !== false ? "checked" : ""}>${t("Bayaran PENUH sudah diterima", "FULL payment received")}</label>
      <label>${t("Nota", "Notes")}<textarea name="nota">${esc(j.nota || "")}</textarea></label>
      <button class="btn penuh">💾 Save</button><button type="button" class="btn putih penuh" data-eo="batal">${t("Batal", "Cancel")}</button>`;
    return f;
  }
  // Tangkap butang Edit sebelum kod lama membawa admin ke borang atas
  document.addEventListener("click", e => {
    const b = e.target.closest('#senaraiOrder [data-o="edit"]');
    if (!b || !dibuka()) return;
    e.stopPropagation();
    const kad = b.closest("details"), j = kew.jualan.find(x => x.id === b.dataset.id);
    if (!j || kad.querySelector(".editOrder")) return;
    [...kad.children].forEach(c => { if (c.tagName !== "SUMMARY") c.hidden = true; });
    kad.append(borang(j));
  }, true);
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-eo]"), f = b?.closest(".editOrder");
    if (!f) return;
    if (b.dataset.eo === "batal") { f.remove(); return lukisSenarai(); }
    if (b.dataset.eo === "buang") { const d = b.closest(".barisEdit"); f.item[d.dataset.n] = null; d.remove(); }
  });
  document.addEventListener("change", e => {
    const el = e.target, f = el.closest(".editOrder");
    if (!f || el.dataset.eo !== "tambah" || !el.value.trim()) return;
    const kod = el.value.trim(), p = [...drafStok.data, ...TETAPAN.produk].find(p => p.kod.toLowerCase() === kod.toLowerCase());
    const i = barisItem(p ? p.kod : kod, 1, p ? p.harga : 0, null);
    f.item.push(i); f.querySelector(".itemEdit").insertAdjacentHTML("beforeend", baris(i, f.item.length - 1)); el.value = "";
  });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset?.eo === "tambah") { e.preventDefault(); e.target.blur(); } });
  document.addEventListener("submit", e => {
    const f = e.target;
    if (!f.classList.contains("editOrder")) return;
    e.preventDefault();
    const lama = kew.jualan.find(x => x.id === f.dataset.id);
    if (!dibuka() || !lama) return;
    const v = n => f.elements.namedItem(n).value.trim(), no0 = n => v(n) === "" ? 0 : nombor(v(n));
    const item = [...f.querySelectorAll(".barisEdit")].map(d => ({ ...f.item[d.dataset.n], qty: Number(d.querySelector('[name="qty"]').value), harga: nombor(d.querySelector('[name="harga"]').value || "x") }));
    const pos = no0("pos"), diskaun = no0("diskaun"), deposit = no0("deposit"), no = v("no").toUpperCase();
    if (!v("nama") || !v("tarikh") || !item.length) return alert(t("Isi nama, tarikh order dan sekurang-kurangnya satu item.", "Enter a name, order date and at least one item."));
    if (!item.every(i => Number.isInteger(i.qty) && i.qty > 0 && i.harga >= 0) || !(pos >= 0) || !(deposit >= 0) || !(diskaun >= 0 && diskaun <= item.reduce((s, i) => s + i.qty * i.harga, 0))) return alert(t("Semak kuantiti, harga, diskaun, pos dan deposit.", "Check quantity, price, discount, shipping and deposit."));
    if (no && kew.jualan.some(j => j.no === no && j.id !== lama.id) && !confirm(t("No. pesanan ini sudah direkod. Simpan juga?", "This order number is already recorded. Save anyway?"))) return;
    const rekod = { ...lama, nama: v("nama"), tel: v("tel"), alamat: v("alamat"), tarikh: v("tarikh"), perlu: v("perlu"), no, pos, diskaun, deposit, status: v("status"), bayar: f.elements.namedItem("bayar").checked, nota: v("nota"), item, u: Date.now() };
    kew.jualan = kew.jualan.map(j => j.id === rekod.id ? rekod : j);
    kewBulan = rekod.tarikh.slice(0, 7); simpanPeti();
    f.remove(); const y = scrollY; lukisSenarai(); scrollTo(0, y);
    const kad = [...document.querySelectorAll("#senaraiOrder details")].find(k => idKad(k) === rekod.id);
    if (kad) { kad.open = true; kad.scrollIntoView({ block: "nearest" }); }
    alert(t("Pesanan disimpan.", "Order saved."));
  });
})();

// Kiraan jumlah terus, no. pesanan automatik dan no. pesanan dalam senarai
(() => {
  const angka = s => { const n = String(s ?? "").trim() === "" ? 0 : nombor(s); return n >= 0 ? n : 0; };
  const noSeterusnya = () => "FAPG" + String(1 + Math.max(0, ...kew.jualan.map(j => +(/^FAPG(\d+)$/i.exec(j.no || "") || [0, 0])[1]))).padStart(5, "0");

  function papanKira(f, item) {
    const med = n => f.elements.namedItem(n);
    const jumlahI = item.reduce((s, i) => s + i.qty * i.harga, 0), diskaun = angka(med("diskaun")?.value), pos = angka(med("pos")?.value);
    const jumlah = Math.max(0, jumlahI - diskaun) + pos, deposit = angka(med("deposit")?.value), baki = med("bayar")?.checked ? 0 : Math.max(0, jumlah - deposit);
    const baris = (a, b, kelas = "") => `<p class="jumlah ${kelas}"><span>${a}</span><span>${b}</span></p>`;
    const html = item.map(i => baris(`${esc(i.nama)}: ${i.qty} x ${rm(i.harga)}`, rm(i.qty * i.harga))).join("")
      + baris(t("Jumlah item", "Items total"), rm(jumlahI))
      + (diskaun ? baris(t("Diskaun", "Discount"), "- " + rm(diskaun)) : "")
      + (pos ? baris("Postage", rm(pos)) : "")
      + baris(t("JUMLAH", "TOTAL"), rm(jumlah), "besar")
      + baris(t("Baki perlu dibayar", "Balance due"), rm(baki));
    let kotak = f.querySelector(".kiraOrder");
    if (!kotak) {
      kotak = Object.assign(document.createElement("div"), { className: "kiraOrder kad" });
      f.querySelector("button.btn.penuh:not([type])").before(kotak);
    }
    if (kotak.dataset.html !== html) { kotak.innerHTML = html; kotak.dataset.html = html; }
  }

  function kemas() {
    if (!dibuka()) return;
    const f = $("#kewJual");
    if (f) {
      const item = [...barisJual], kod = f.elements.kod.value.trim();
      if (kod) { // item yang sedang ditaip turut dikira, kerana ia disimpan bersama
        const i = barisItem(kod, angka(f.elements.qty.value), f.elements.harga.value.trim() ? angka(f.elements.harga.value) : null, null);
        item.push({ ...i, harga: i.harga || 0 });
      }
      papanKira(f, item);
      const no = f.elements.no;
      if (document.activeElement !== no && (no.dataset.auto === undefined || (no.value === no.dataset.auto && no.value !== noSeterusnya())))
        if (!no.value || no.value === no.dataset.auto) no.value = no.dataset.auto = noSeterusnya();
    }
    document.querySelectorAll(".editOrder").forEach(e => papanKira(e, [...e.querySelectorAll(".barisEdit")].map(d => ({
      nama: e.item[d.dataset.n].nama, qty: angka(d.querySelector('[name="qty"]').value), harga: angka(d.querySelector('[name="harga"]').value) }))));
  }
  setInterval(kemas, 500);
  ["input", "change", "click"].forEach(x => document.addEventListener(x, () => setTimeout(kemas, 0)));

  const asal = lukisSenarai;
  lukisSenarai = function () {
    asal();
    document.querySelectorAll("#senaraiOrder details").forEach(k => {
      const id = k.querySelector('[data-o="padam"]')?.dataset.id, j = kew.jualan.find(x => x.id === id), s = k.querySelector("summary");
      if (!j || !s) return;
      s.querySelector(".noOrder")?.remove();
      if (j.no) s.insertAdjacentHTML("afterbegin", `<small class="noOrder"><b>${esc(j.no)}</b><br></small>`);
    });
  };
})();

// Medan Event dan Wish card pada pesanan
(() => {
  const EVENT = ["Graduasi", "Hari Jadi", "Anniversary", "Perkahwinan", "Pertunangan", "Hari Ibu", "Hari Bapa", "Hari Guru", "Valentine"];
  const tambahMedan = f => {
    const nota = f.elements.namedItem("nota");
    if (!nota || f.elements.namedItem("event")) return;
    const j = kew.jualan.find(x => x.id === f.dataset.id) || {};
    nota.closest("label").insertAdjacentHTML("beforebegin", `<label>Event<input name="event" list="senaraiEvent" value="${esc(j.event || "")}" placeholder="${t("contoh: Graduasi", "e.g. Graduation")}" autocomplete="off"></label>
      <datalist id="senaraiEvent">${EVENT.map(x => `<option value="${x}">`).join("")}</datalist>
      <div class="dua">${[["tarikhDeposit", t("Tarikh bayar deposit", "Deposit paid on")], ["tarikhBaki", t("Tarikh bayar baki", "Balance paid on")]].map(([n, l]) => `<label>${l}<input type="date" name="${n}" value="${esc(j[n] || "")}"></label>`).join("")}</div>
      <label>Wish card (${t("ucapan", "message")})<textarea name="wishcard">${esc(j.wishcard || "")}</textarea></label>`);
  };
  const semua = () => { if (dibuka()) document.querySelectorAll("#kewJual, .editOrder").forEach(tambahMedan); };
  setInterval(semua, 500);
  document.addEventListener("click", () => setTimeout(semua, 0));

  // Kod simpan sedia ada tidak tahu medan baharu: tambah pada rekod selepas disimpan
  document.addEventListener("submit", e => {
    const f = e.target;
    if (f.id !== "kewJual" && !f.classList?.contains("editOrder")) return;
    const event = f.elements.namedItem("event")?.value.trim() || "", wishcard = f.elements.namedItem("wishcard")?.value.trim() || "";
    const tarikhDeposit = f.elements.namedItem("tarikhDeposit")?.value || "", tarikhBaki = f.elements.namedItem("tarikhBaki")?.value || "";
    const sebelum = new Map(kew.jualan.map(j => [j.id, j.u]));
    setTimeout(() => {
      const j = kew.jualan.find(x => f.dataset.id ? x.id === f.dataset.id && x.u !== sebelum.get(x.id) : !sebelum.has(x.id));
      if (!j) return; // simpanan gagal
      Object.assign(j, { event, wishcard, tarikhDeposit, tarikhBaki, u: Date.now() });
      simpanPeti(); if ($("#senaraiOrder")) lukisSenarai();
    }, 0);
  }, true);

  const asal = lukisSenarai;
  lukisSenarai = function () {
    asal();
    document.querySelectorAll("#senaraiOrder details").forEach(k => {
      const j = kew.jualan.find(x => x.id === k.querySelector('[data-o="padam"]')?.dataset.id);
      k.querySelector(".infoEvent")?.remove();
      if (j && (j.event || j.wishcard)) k.querySelector("summary").insertAdjacentHTML("afterend", `<p class="infoEvent">${j.event ? `Event: ${esc(j.event)}<br>` : ""}${j.wishcard ? `Wish card: ${esc(j.wishcard)}` : ""}</p>`);
    });
  };
})();

// Pelanggan: dikumpul daripada semua pesanan
(() => {
  const kunciTel = x => String(x || "").replace(/\D/g, "").replace(/^60/, "0");
  const kunciNama = x => String(x || "").trim().toLowerCase().replace(/\s+/g, " ");
  const jumlahJ = j => Math.max(0, j.item.reduce((s, i) => s + i.qty * i.harga, 0) - (j.diskaun || 0)) + (j.pos || 0);
  let cari = "";
  function pelanggan() {
    const senarai = [];
    // Pesanan bernombor telefon diproses dahulu, supaya pesanan tanpa telefon boleh dipadankan ikut nama
    const susunan = [...kew.jualan].sort((a, b) => !!kunciTel(b.tel) - !!kunciTel(a.tel) || String(b.tarikh).localeCompare(a.tarikh));
    for (const j of susunan) {
      const tel = kunciTel(j.tel), nama = kunciNama(j.nama);
      if (!nama && !tel) continue;
      let p = senarai.find(p => tel ? p.kunciTel === tel : p.kunciNama === nama);
      if (!p) senarai.push(p = { kunciTel: tel, kunciNama: nama, nama: j.nama, tel: j.tel || "", alamat: "", order: [] });
      p.order.push(j);
    }
    // Butiran diambil daripada pesanan terkini yang mengisinya
    for (const p of senarai) {
      p.order.sort((a, b) => String(b.tarikh).localeCompare(a.tarikh));
      for (const k of ["nama", "tel", "alamat"]) p[k] = p.order.find(j => j[k])?.[k] || p[k];
    }
    return senarai.sort((a, b) => String(a.nama).localeCompare(b.nama));
  }
  // Kod diskaun pelanggan: FAPGV0001, FAPGV0002, ...
  const baucar = () => kew.tetapan?.voucher || {};
  const kunciB = p => [p.kunciTel, p.kunciNama].find(k => k && baucar()[k]) || p.kunciTel || p.kunciNama;
  const kodBaharu = () => "FAPGV" + String(1 + Math.max(0, ...Object.values(baucar()).map(v => +(/^FAPGV(\d+)$/.exec(v.kod) || [0, 0])[1]))).padStart(4, "0");
  const simpanB = (k, v) => { kew.tetapan = { ...kew.tetapan, voucher: { ...baucar(), [k]: v }, u: Date.now() }; simpanPeti(); };
  const teks = p => `${p.nama} ${p.tel} ${p.alamat} ${baucar()[kunciB(p)]?.kod || ""}`.toLowerCase();
  function isiBorang(p) {
    const f = $("#kewJual");
    if (!f) return;
    for (const k of ["nama", "tel", "alamat"]) if (f.elements.namedItem(k)) f.elements.namedItem(k).value = p[k] || "";
    const b = baucar()[kunciB(p)], kotak = f.querySelector(".cadangan");
    kotak?.replaceChildren();
    if (b?.layak) kotak?.insertAdjacentHTML("beforeend", `<p class="nota">${t("Pelanggan layak diskaun. Kod", "Customer qualifies for a discount. Code")}: <b>${esc(b.kod)}</b></p>`);
    f.scrollIntoView({ block: "start" });
  }
  function halaman() {
    const l = pelanggan();
    return `<div class="sempit"><h1>${t("Pelanggan", "Customers")} (${l.length})</h1><input type="search" id="cariPelanggan" placeholder="${t("Cari nama atau telefon", "Search name or phone")}" value="${esc(cari)}">
      ${l.map((p, i) => `<details class="kad pelanggan" data-cari="${esc(teks(p))}" ${teks(p).includes(cari) ? "" : "hidden"}><summary><b>${esc(p.nama)}</b> · ${esc(p.tel || t("tiada telefon", "no phone"))}</summary>
        <p>${esc(p.alamat || t("Tiada alamat", "No address"))}</p><p>${p.order.length} ${t("pesanan", "order(s)")} · ${rm(p.order.reduce((s, j) => s + jumlahJ(j), 0))}</p>
        ${p.order.map(j => `<p><small>${esc(j.tarikh)} · ${esc(j.no || "-")} · ${rm(jumlahJ(j))}<br>${j.item.map(x => `${x.qty} x ${esc(x.nama)}`).join(", ")}</small></p>`).join("")}
        <label><input type="checkbox" data-layak="${i}" ${baucar()[kunciB(p)]?.layak ? "checked" : ""}> ${t("Penuhi syarat diskaun", "Meets discount requirement")}</label>
        ${baucar()[kunciB(p)]?.layak ? `<label>${t("Kod diskaun", "Discount code")}<input data-kodb="${i}" value="${esc(baucar()[kunciB(p)].kod)}"></label>` : ""}
        <button type="button" class="btn penuh" data-plg="${i}">+ ${t("Pesanan baharu", "New order")}</button></details>`).join("")}</div>`;
  }
  document.addEventListener("change", e => {
    const el = e.target, { layak, kodb } = el.dataset;
    if ((layak === undefined && kodb === undefined) || !dibuka()) return;
    const p = pelanggan()[layak ?? kodb], k = kunciB(p), lama = baucar()[k];
    if (layak !== undefined) simpanB(k, { kod: lama?.kod || kodBaharu(), layak: el.checked });
    else {
      const kod = el.value.trim().toUpperCase();
      if (!kod || Object.entries(baucar()).some(([x, v]) => x !== k && v.kod === kod)) { el.value = lama.kod; return alert(t("Kod kosong atau sudah digunakan.", "Code is empty or already used.")); }
      simpanB(k, { ...lama, kod });
    }
    const y = scrollY, nama = p.kunciNama; papar(); scrollTo(0, y);
    const kad = [...document.querySelectorAll(".pelanggan")].find(d => d.dataset.cari.startsWith(nama));
    if (kad) kad.open = true;
  });
  // Cadangan nama semasa menaip dalam borang pesanan baharu
  let padanan = [];
  function cadang(el) {
    const q = kunciNama(el.value), label = el.closest("label");
    let kotak = el.form.querySelector(".cadangan");
    if (!kotak) { kotak = Object.assign(document.createElement("div"), { className: "cadangan pilihan" }); label.after(kotak); }
    padanan = pelanggan().filter(p => !q || teks(p).includes(q)).slice(0, 8);
    kotak.innerHTML = padanan.map((p, i) => `<button type="button" class="ikon" data-cadang="${i}">${esc(p.nama)}${p.tel ? " · " + esc(p.tel) : ""}</button>`).join("");
  }
  const namaBorang = el => el.name === "nama" && el.form?.id === "kewJual";
  document.addEventListener("focusin", e => { if (dibuka() && namaBorang(e.target)) cadang(e.target); });
  document.addEventListener("input", e => {
    if (dibuka() && namaBorang(e.target)) cadang(e.target);
    if (e.target.id === "cariPelanggan") {
      cari = e.target.value.toLowerCase();
      document.querySelectorAll(".pelanggan").forEach(k => { k.hidden = !k.dataset.cari.includes(cari); });
    }
  });
  document.addEventListener("click", e => {
    const c = e.target.closest("[data-cadang]"), b = e.target.closest("[data-plg]");
    if (c && dibuka()) return isiBorang(padanan[c.dataset.cadang]);
    if (b && dibuka()) {
      const p = pelanggan()[b.dataset.plg];
      location.hash = "#admin-order";
      setTimeout(() => isiBorang(p), 100);
    }
  });
  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (!location.hash.startsWith("#admin") || !dibuka()) return;
    const sendiri = location.hash === "#admin-pelanggan";
    if (sendiri) $("#halaman").innerHTML = barAdmin() + halaman();
    const a = $('#halaman .pilihan a[href="#admin-tempahan"]');
    if (!a) return;
    a.textContent = `🔔 ${t("Peringatan", "Reminders")}`;
    a.insertAdjacentHTML("afterend", `<a class="ikon" href="#admin-pelanggan">👤 ${t("Pelanggan", "Customers")}</a>${sendiri ? `<a class="ikon" href="#admin-produk">Product</a>` : ""}`);
  };
})();

// Gambar tambahan: dipaparkan sebagai galeri pada halaman produk
(() => {
  const sumber = s => s === "stok" ? drafStok.data : draf.data.produk;
  const simpanS = s => s === "stok" ? simpanDraf("fa_drafstok", drafStok) : simpanDraf("fa_draf", draf);
  document.addEventListener("change", async e => {
    const el = e.target, { gtambah: s, i } = el.dataset;
    if (!s || !dibuka() || !el.files.length) return;
    const p = sumber(s)[i], fail = [...el.files], asal = p.tambahan || [], baru = [];
    el.disabled = true;
    try { for (const f of fail) baru.push(await kecilkan(f, 600)); }
    catch { el.disabled = false; return tidakBoleh(); }
    p.tambahan = [...asal, ...baru];
    if (!simpanS(s)) p.tambahan = asal; // storan penuh: simpanDraf sudah memberi amaran
    semulaAdmin();
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-gbuang]");
    if (!b || !dibuka() || !confirm(t("Buang gambar ini?", "Remove this photo?"))) return;
    const { gbuang: s, i, n } = b.dataset;
    sumber(s)[i].tambahan.splice(n, 1); simpanS(s); semulaAdmin();
  });
})();

// Menu admin di sebelah tepi (telefon: dibuka dengan butang ☰)
(() => {
  document.head.insertAdjacentHTML("beforeend", `<style>
  #menuTepi{position:fixed;top:0;bottom:0;left:0;z-index:120;width:230px;display:flex;flex-direction:column;flex-wrap:nowrap;overflow-y:auto;margin:0;padding:16px 12px;gap:6px;background:#fff;border-right:1px solid #e9bfce}
  #menuTepi>*{flex:none;text-align:left}
  #menuTepi .jenama{font-weight:700;font-size:18px;margin-bottom:10px;color:#2b2226}
  #butangMenu{position:fixed;left:12px;bottom:12px;z-index:121}
  @media (max-width:899px){#menuTepi{transform:translateX(-100%);visibility:hidden}body.menuBuka #menuTepi{transform:none;visibility:visible;padding-bottom:80px}}
  @media (min-width:900px){#butangMenu{display:none}body.adaMenu{padding-left:230px}}
  </style>`);
  const butang = document.body.appendChild(Object.assign(document.createElement("button"), { type: "button", id: "butangMenu", className: "btn", textContent: "☰ Menu", hidden: true }));
  butang.addEventListener("click", () => document.body.classList.toggle("menuBuka"));
  function pasang() {
    const nav = $("#halaman [data-kunci-akaun]")?.parentElement;
    butang.hidden = !nav;
    document.body.classList.toggle("adaMenu", !!nav);
    if (!nav) return document.body.classList.remove("menuBuka");
    if (nav.id !== "menuTepi") nav.id = "menuTepi";
    if (!nav.querySelector(".jenama")) nav.insertAdjacentHTML("afterbegin", `<div class="jenama">FA Petals Gallery</div>`);
    nav.querySelectorAll("a").forEach(a => { const aktif = a.getAttribute("href") === location.hash; if (a.classList.contains("btn") !== aktif) { a.classList.toggle("btn", aktif); a.classList.toggle("ikon", !aktif); } });
  }
  new MutationObserver(pasang).observe($("#halaman"), { childList: true, subtree: true });
  document.addEventListener("click", e => { if (e.target.closest("#menuTepi a, #menuTepi button") || !e.target.closest("#menuTepi, #butangMenu")) document.body.classList.remove("menuBuka"); });
  setTimeout(pasang, 0);
})();

document.addEventListener("click", e => {
  const b = e.target.closest("[data-guna-harga]");
  if (!b || !dibuka()) return;
  const s = b.dataset.gunaHarga, p = (s === "stok" ? drafStok.data : draf.data.produk)[b.dataset.i];
  if (!confirm(`${t("Tukar harga jual kepada", "Change the selling price to")} RM ${b.dataset.harga}?`)) return;
  p.harga = Number(b.dataset.harga);
  if (s === "stok") simpanDraf("fa_drafstok", drafStok); else simpanDraf("fa_draf", draf);
  semulaAdmin();
});
