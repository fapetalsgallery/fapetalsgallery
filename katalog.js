// [tajuk, penerangan]. Ayat panjang yang pernah ditaip sebagai tajuk dianggap penerangan.
const kepalaMedia = d => { const tajuk = d.mediaTajuk || "Media", p = d.mediaPenerangan; return tajuk.length > 60 ? ["Media", p ?? tajuk] : [tajuk, p || ""]; };
// Katalog ringan, butang Kembali, kalkulator %, dan Media untuk pelanggan
(() => {
  let jenis = "", kat = "", cari = "", buka = "";
  const sumber = s => s === "stok" ? drafStok.data : draf.data.produk;
  const simpanS = s => s === "stok" ? simpanDraf("fa_drafstok", drafStok) : simpanDraf("fa_draf", draf);
  const susun = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
  const semua = () => ["stok", "produk"].flatMap(s => sumber(s).map(p => ({ s, p }))).sort((a, b) => susun(a.p.kod, b.p.kod));
  const chip = (nama, v, label, kini) => `<button type="button" class="${v === kini ? "btn" : "ikon"}" data-${nama}="${esc(v)}">${esc(label)}</button>`;

  function borang(s, p) {
    const i = sumber(s).indexOf(p), katS = [...new Set([...senaraiKategori(draf.data), p.kat].filter(Boolean))];
    const kira = [...(kew.kiraan || [])].sort((a, b) => susun(a.nama, b.nama)), pautan = kira.find(k => k.kodProduk === p.kod);
    const inp = (n, l, v, x = "") => `<label>${l}<input name="${n}" value="${esc(v ?? "")}" ${x}></label>`;
    return `<form class="borangItem" novalidate data-s="${s}" data-kod="${esc(p.kod)}">
      ${inp("kod", t("Kod produk", "Product code"), p.kod)}${inp("nama", t("Nama", "Name"), p.nama)}
      <div class="dua">${inp("harga", t("Harga (RM)", "Price (RM)"), p.harga, 'inputmode="decimal"')}${inp("stok", t("Stok", "Stock"), s === "stok" ? p.stok : p.baki, `inputmode="numeric" ${p.warna?.length ? "readonly" : ""}`)}</div>
      <label>${t("Kategori", "Category")}<select name="kat">${katS.map(x => `<option ${x === p.kat ? "selected" : ""}>${esc(x)}</option>`).join("")}<option value="*">+ ${t("Kategori baharu...", "New category...")}</option></select></label>
      <label>Status<select name="status"><option value="produk" ${s === "produk" ? "selected" : ""}>Pre-order</option><option value="stok" ${s === "stok" ? "selected" : ""}>Ready stock</option></select></label>
      <label>${t("Penerangan", "Description")}<textarea name="info">${esc(p.info || "")}</textarea></label>
      <label>Costing<select name="costing"><option value="">-</option>${kira.map(k => `<option value="${k.id}" ${k === pautan ? "selected" : ""}>${esc(k.nama)}</option>`).join("")}</select></label>
      ${pautan ? `<p>${t("Kos seunit", "Unit cost")}: ${rm(kew.kos[p.kod] || 0)} · ${t("Harga cadangan", "Suggested price")}: <b>${rm(jumlahKira(pautan, new Set([pautan.id])).cadangan)}</b></p>` : `<p><button type="button" class="ikon" data-buatkira>+ ${t("Buat costing di Kalkulator", "Create it in the Calculator")}</button></p>`}
      <label><input type="checkbox" name="nampak" ${p.sorok ? "" : "checked"}> ${t("Kelihatan kepada customer", "Visible to customer")}</label>
      <button class="btn penuh">💾 Save</button>
      ${gambar(p)}<label>${t("Tukar gambar utama", "Change main photo")}<input type="file" accept="image/*" data-pf="${s}" data-i="${i}"></label>
      <div class="galeri">${(p.tambahan || []).map((r, n) => `<div><img class="gambar" src="${esc(srcGambar(r))}" alt=""><button type="button" class="ikon" data-gbuang="${s}" data-i="${i}" data-n="${n}">✕</button></div>`).join("")}</div>
      <label>${t("Tambah gambar lain", "Add more photos")}<input type="file" accept="image/*" multiple data-gtambah="${s}" data-i="${i}"></label>
      <button type="button" class="ikon" data-padamitem>🗑️ ${t("Padam item", "Delete item")}</button></form>`;
  }
  function lukis() {
    const el = $("#katalogBaru");
    if (!el) return;
    const l = semua(), kategori = [...new Set([...senaraiKategori(draf.data), ...l.map(x => x.p.kat)].filter(Boolean))];
    el.innerHTML = `<div class="pilihan">${[["", t("Semua item", "All items")], ["produk", "Pre-order"], ["stok", "Ready stock"]].map(([v, n]) => chip("jenisk", v, n, jenis)).join("")}</div>
      <div class="pilihan">${[["", t("Semua kategori", "All categories")], ...kategori.map(k => [k, k])].map(([v, n]) => chip("katk", v, n, kat)).join("")}</div>
      <input type="search" id="cariKat" placeholder="${t("Cari kod atau nama", "Search code or name")}" value="${esc(cari)}">
      ${l.filter(x => (!jenis || x.s === jenis) && (!kat || x.p.kat === kat)).map(({ s, p }) => {
        const id = s + ":" + p.kod, g = gambar(p);
        return `<div class="kad barisItem" data-cari="${esc(`${p.kod} ${p.nama}`.toLowerCase())}" ${`${p.kod} ${p.nama}`.toLowerCase().includes(cari) ? "" : "hidden"}><div class="kepalaItem" data-bukaitem="${esc(id)}" role="button" tabindex="0"><span><b>${esc(p.kod)}</b> · ${esc(p.nama)}<br><small>${s === "stok" ? "Ready stock" : "Pre-order"} · ${t("Stok", "Qty")} ${esc((s === "stok" ? p.stok : p.baki) ?? "-")} · ${rm(p.harga)}${p.sorok ? " · 🚫" : ""}</small></span><span class="kecil">${g}</span></div>${buka === id ? borang(s, p) : ""}</div>`;
      }).join("")}`;
  }
  let bukaBaru = false;
  function baru() {
    const el = $("#borangBaru");
    if (!el) return;
    const inp = (n, l, x = "") => `<label>${l}<input name="${n}" ${x}></label>`;
    el.innerHTML = `<button type="button" class="btn penuh" data-produkbaru>+ New product</button>${bukaBaru ? `<form id="produkBaru" class="kad" novalidate>
      <label>Status<select name="status"><option value="produk">Pre-order</option><option value="stok">Ready stock</option></select></label>
      ${inp("kod", t("Kod produk (pilihan)", "Product code (optional)"))}${inp("nama", t("Nama", "Name"))}<div class="dua">${inp("harga", t("Harga (RM)", "Price (RM)"), 'inputmode="decimal"')}${inp("stok", t("Stok", "Stock"), 'inputmode="numeric"')}</div>
      ${inp("kat", t("Kategori (pilih atau taip baharu)", "Category (choose or type a new one)"), 'list="senaraiKatBaru" autocomplete="off"')}<datalist id="senaraiKatBaru">${senaraiKategori(draf.data).map(k => `<option value="${esc(k)}">`).join("")}</datalist>
      <label>${t("Penerangan", "Description")}<textarea name="info"></textarea></label>${inp("foto", t("Gambar", "Photo"), 'type="file" accept="image/*"')}
      <label><input type="checkbox" name="nampak" checked> ${t("Kelihatan kepada customer (tanpa harga, disembunyikan)", "Visible to customer (hidden without a price)")}</label>
      <button class="btn penuh">💾 Save</button></form>` : ""}`;
  }
  async function tambahProduk(f) {
    const v = n => f.elements.namedItem(n).value.trim(), s = v("status"), harga = v("harga") ? nombor(v("harga")) : 0, stok = v("stok") ? Number(v("stok")) : 0;
    const kod = v("kod") || (s === "stok" ? "RS-" : "NEW-") + Date.now().toString(36).slice(-5).toUpperCase();
    if (!(harga >= 0) || !(Number.isInteger(stok) && stok >= 0)) return alert(t("Harga dan stok mesti nombor.", "Price and stock must be numbers."));
    if (semua().some(x => x.p.kod.toLowerCase() === kod.toLowerCase())) return alert(t("Kod sudah digunakan.", "Code already used."));
    const fail = f.elements.foto.files[0];
    let foto = "";
    if (fail) { try { foto = await kecilkan(fail, 600); } catch { return tidakBoleh(); } }
    const p = { kod, nama: v("nama") || kod, kat: v("kat") || (s === "stok" ? "Ready Stock" : "Lain-lain"), harga, info: v("info"), img: -1, gambar: foto, sorok: !f.elements.nampak.checked || !v("harga") };
    p[s === "stok" ? "stok" : "baki"] = stok;
    sumber(s).unshift(p);
    if (!simpanS(s)) return sumber(s).shift();
    bukaBaru = false; buka = s + ":" + kod; jenis = kat = cari = ""; baru(); lukis();
    setTimeout(() => $("#butangSimpan")?.click(), 50);
  }
  document.addEventListener("submit", e => { if (e.target.id === "produkBaru") { e.preventDefault(); if (dibuka()) tambahProduk(e.target); } });
  document.addEventListener("click", e => { if (e.target.closest("[data-produkbaru]")) { bukaBaru = !bukaBaru; baru(); } });
  function simpanItem(f) {
    const v = n => f.elements.namedItem(n).value.trim(), dari = f.dataset.s, lama = f.dataset.kod, p = sumber(dari).find(x => x.kod === lama);
    const kod = v("kod"), harga = nombor(v("harga") || "x"), stok = v("stok") === "" ? undefined : Number(v("stok")), ke = v("status");
    let kategori = v("kat") === "*" ? (prompt(t("Nama kategori baharu", "New category name")) || "").trim() : v("kat");
    if (!p || !kod || !v("nama") || !(harga >= 0) || (stok !== undefined && !(Number.isInteger(stok) && stok >= 0)) || !kategori) return alert(t("Semak kod, nama, harga, stok dan kategori.", "Check code, name, price, stock and category."));
    if (semua().some(x => x.p !== p && x.p.kod.toLowerCase() === kod.toLowerCase())) return alert(t("Kod sudah digunakan.", "Code already used."));
    kew.jualan.forEach(j => j.item.forEach(i => { if (i.kod === lama && (i.kod !== kod || i.nama !== v("nama"))) { i.kod = kod; i.nama = v("nama"); j.u = Date.now(); } }));
    if (kod !== lama && kew.kos[lama] !== undefined) { kew.kos[kod] = kew.kos[lama]; delete kew.kos[lama]; kew.kosU = { ...kew.kosU, [kod]: Date.now() }; }
    (kew.kiraan || []).forEach(k => {
      let baru = k.kodProduk === lama ? kod : k.kodProduk;
      if (k.id === v("costing")) baru = kod; else if (baru === kod) baru = "-";
      if (baru !== k.kodProduk) { k.kodProduk = baru; k.u = Date.now(); }
    });
    Object.assign(p, { kod, nama: v("nama"), harga, kat: kategori, info: v("info"), sorok: !f.elements.namedItem("nampak").checked });
    if (stok !== undefined) p[dari === "stok" ? "stok" : "baki"] = stok;
    if (ke !== dari) {
      sumber(dari).splice(sumber(dari).indexOf(p), 1);
      if (ke === "stok") p.stok = stok ?? 0; else p.baki = stok;
      sumber(ke).unshift(p);
    }
    buka = ke + ":" + kod;
    const ok = simpanS(dari) && (ke === dari || simpanS(ke));
    simpanPeti(); lukis();
    if (ok) setTimeout(() => $("#butangSimpan")?.click(), 50); // terbitkan terus
  }

  const tingkapMedia = () => (TETAPAN.media || []).filter(m => m.awam);
  const paparAsal = papar;
  papar = function () {
    paparAsal();
    const h = location.hash;
    $('a[href="#/reviews"]')?.insertAdjacentHTML("afterend", `<a href="#/media" class="${h === "#/media" ? "aktif" : ""}">Media</a>`);
    if (h === "#/media") $("#halaman").innerHTML = `<div class="sempit"><div class="hero"><h1>${esc(kepalaMedia(TETAPAN)[0])}</h1>${kepalaMedia(TETAPAN)[1] ? `<p>${esc(kepalaMedia(TETAPAN)[1])}</p>` : ""}</div>${[["moment", "01. Customer Moment"], ["event", "02. Events"]].map(([k, tajuk]) => `<h2>${tajuk}</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${tingkapMedia().filter(m => (m.bahagian || "moment") === k).map(m => `<figure class="kad" style="margin:0;padding:8px"><img src="${esc(m.url)}" alt="${esc(m.info || "FA Petals Gallery")}" style="display:block;width:100%;border-radius:10px" loading="lazy">${m.info ? `<figcaption>${esc(m.info)}</figcaption>` : ""}</figure>`).join("") || `<p>${t("Belum ada gambar.", "No photos yet.")}</p>`}</div>`).join("")}</div>`;
    if (!h.startsWith("#admin") || !dibuka()) return;
    lukis(); baru();
    if (h === "#admin-media") $("#halaman h1")?.insertAdjacentHTML("afterend", `<label class="kad">${t("Tajuk halaman Media (dipaparkan kepada customer)", "Media page header (shown to customers)")}<input data-mediatajuk maxlength="60" value="${esc(kepalaMedia(draf.data)[0])}"></label><label class="kad">${t("Penerangan header", "Header description")}<textarea data-mediapenerangan rows="5">${esc(kepalaMedia(draf.data)[1])}</textarea></label>`);
    if (h === "#admin-media") (draf.data.media || []).forEach(m => {
      $(`[data-namamedia="${m.id}"]`)?.closest("label").insertAdjacentHTML("afterend", `<label>${t("Penerangan", "Description")}<textarea data-mediainfo="${m.id}">${esc(m.info || "")}</textarea></label><label>${t("Kategori", "Category")}<select data-mediabahagian="${m.id}"><option value="moment">01. Customer Moment</option><option value="event" ${m.bahagian === "event" ? "selected" : ""}>02. Events</option></select></label>`);
      $(`[data-namamedia="${m.id}"]`)?.closest("label").insertAdjacentHTML("afterend", `<button type="button" class="${m.awam ? "btn" : "btn putih"} penuh" data-awam="${m.id}">${m.awam ? `👁️ ${t("Kelihatan kepada customer", "Visible to customer")}` : `🚫 ${t("Tidak kelihatan kepada customer", "Not visible to customer")}`}</button>`);
    });
    if (h === "#admin-gaji" && $("#kiraGaji") && !$("#kiraPersen")) {
      $("#kiraGaji").insertAdjacentHTML("afterbegin", `<div class="kad" id="kiraPersen"><h2>${t("Kalkulator potongan %", "Deduction % calculator")}</h2><label>${t("Staf", "Staff")}<select id="pStaf"><option value="">-</option>${(kew.staf || []).map(s => `<option value="${s.id}">${esc(s.nama)}</option>`).join("")}</select></label>
        ${[["pAsas", t("Gaji pokok", "Basic salary")], ["pElaun", "Allowance"], ["pOt", "Overtime"], ["pPct", "%"]].map(([id, l]) => `<label>${l}<input id="${id}" inputmode="decimal"></label>`).join("")}<p id="pHasil" role="status"></p></div>`);
    }
  };
  const peratus = () => { const n = id => nombor($("#" + id).value || "0") || 0, jum = n("pAsas") + n("pElaun") + n("pOt"); $("#pHasil").innerHTML = `(${rm(n("pAsas"))} + ${rm(n("pElaun"))} + ${rm(n("pOt"))}) × ${n("pPct")}% = <b>${rm(jum * n("pPct") / 100)}</b>`; };
  document.addEventListener("input", e => {
    if (["pAsas", "pElaun", "pOt", "pPct"].includes(e.target.id)) peratus();
    if (e.target.id === "cariKat") { cari = e.target.value.toLowerCase(); document.querySelectorAll(".barisItem").forEach(k => { k.hidden = !k.dataset.cari.includes(cari); }); }
  });
  document.addEventListener("change", e => {
    if (e.target.id !== "pStaf") return;
    const s = (kew.staf || []).find(x => x.id === e.target.value);
    $("#pAsas").value = s?.asas || ""; $("#pElaun").value = s?.elaun || ""; peratus();
  });
  document.addEventListener("submit", e => { if (e.target.classList.contains("borangItem")) { e.preventDefault(); if (dibuka()) simpanItem(e.target); } });
  document.addEventListener("click", e => {
    const d = s => e.target.closest(s);
    if (d("[data-kembali]")) { const tk = d(".tingkap"); if (tk) return tk.remove(); const b = d("details"); if (b) b.open = false; return; }
    if (!dibuka()) return;
    if (d("[data-jenisk]")) { jenis = d("[data-jenisk]").dataset.jenisk; return lukis(); }
    if (d("[data-katk]")) { kat = d("[data-katk]").dataset.katk; return lukis(); }
    if (d("[data-bukaitem]")) { const id = d("[data-bukaitem]").dataset.bukaitem; buka = buka === id ? "" : id; return lukis(); }
    const f = d(".borangItem");
    if (f && d("[data-padamitem]")) { const l = sumber(f.dataset.s), i = l.findIndex(x => x.kod === f.dataset.kod); if (confirm(`${t("Padam item ini?", "Delete this item?")} ${l[i].nama}`)) { l.splice(i, 1); simpanS(f.dataset.s); buka = ""; lukis(); } }
    if (f && d("[data-buatkira]")) {
      const p = sumber(f.dataset.s).find(x => x.kod === f.dataset.kod);
      location.hash = "#admin-kos";
      setTimeout(() => { $('#halaman [data-m="baru"]')?.click(); setTimeout(() => { if (edKira) { Object.assign(edKira, { nama: p.nama, kodProduk: p.kod }); semulaKos(); } }, 60); }, 250);
    }
    if (d("[data-awam]")) { const m = draf.data.media.find(x => x.id === d("[data-awam]").dataset.awam); m.awam = !m.awam; simpanDraf("fa_draf", draf); const y = scrollY; papar(); scrollTo(0, y); }
  });
  // Butang Kembali pada setiap popup dan panel butiran
  const butang = () => `<button type="button" class="ikon butangKembali" data-kembali>← ${t("Kembali", "Back")}</button>`;
  new MutationObserver(() => document.querySelectorAll(".tingkap section").forEach(s => { if (!s.querySelector(".butangKembali")) s.insertAdjacentHTML("afterbegin", butang()); })).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("toggle", e => { const d = e.target; if (d.open && d.matches("details.butiran") && !d.querySelector(":scope > .butangKembali")) d.querySelector("summary").insertAdjacentHTML("afterend", butang()); }, true);
  document.head.insertAdjacentHTML("beforeend", `<style>.kepalaItem{display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer}.kecil .gambar{width:52px;height:52px;object-fit:cover;margin:0;border-radius:10px}.barisItem{content-visibility:auto;contain-intrinsic-size:auto 84px}@media(min-width:1000px){details.butiran>.butangKembali{margin-bottom:8px}}</style>`);
})();

// Butang Back, gambar ulasan tambahan, dan status item dalam edit pesanan
(() => {
  const paparAsal = papar;
  papar = function () {
    paparAsal();
    const h = location.hash;
    if (h && h !== "#/" && h !== "#admin") $("#halaman").insertAdjacentHTML("afterbegin", `<button type="button" class="ikon" data-undur style="margin:8px">← Back</button>`);
    if (h.startsWith("#admin") && dibuka()) {
      const f = $("#ulasanBaru");
      if (f) f.elements.foto.multiple = true;
      document.querySelectorAll('[data-l="padamulasan"]').forEach(b => b.parentElement.insertAdjacentHTML("beforeend", ` <label class="ikon">➕ ${t("Tambah gambar", "Add photos")}<input type="file" accept="image/*" multiple hidden data-ulasanfoto="${b.dataset.i}"></label>${drafKand.data.ulasan[b.dataset.i]?.lain?.length ? ` <button type="button" class="ikon" data-buanggambar="${b.dataset.i}">✕ ${t("Buang gambar tambahan", "Remove extra photos")}</button>` : ""}`));
    }
  };
  const simpanKand = () => simpanDraf("fa_drafkandungan", drafKand);
  async function tambahGambar(u, fail) {
    const baru = [];
    for (const f of fail) baru.push(await kecilkan(f, 600));
    const lama = u.lain;
    u.lain = [...(lama || []), ...baru].slice(0, 6);
    if (!simpanKand()) u.lain = lama;
    semulaAdmin();
  }
  // Borang ulasan baharu: gambar kedua dan seterusnya
  document.addEventListener("submit", e => {
    if (e.target.id !== "ulasanBaru") return;
    const lebih = [...e.target.elements.foto.files].slice(1), dulu = drafKand.data.ulasan[0];
    if (!lebih.length) return;
    let cuba = 0;
    const tunggu = setInterval(() => {
      const u = drafKand.data.ulasan[0];
      if (u && u !== dulu) { clearInterval(tunggu); tambahGambar(u, lebih).catch(tidakBoleh); } else if (++cuba > 50) clearInterval(tunggu);
    }, 200);
  }, true);
  document.addEventListener("change", e => {
    const el = e.target, d = el.dataset;
    if (!dibuka()) return;
    if (d.ulasanfoto !== undefined && el.files.length) tambahGambar(drafKand.data.ulasan[d.ulasanfoto], [...el.files]).catch(tidakBoleh);
    if (d.mediapenerangan !== undefined) { draf.data.mediaPenerangan = el.value.trim(); draf.data.mediaTajuk = kepalaMedia(draf.data)[0]; simpanDraf("fa_draf", draf); }
    if (d.mediatajuk !== undefined) { draf.data.mediaTajuk = el.value.trim() || "Media"; simpanDraf("fa_draf", draf); }
    if (d.mediabahagian) { draf.data.media.find(m => m.id === d.mediabahagian).bahagian = el.value; simpanDraf("fa_draf", draf); }
    if (d.mediainfo) { draf.data.media.find(m => m.id === d.mediainfo).info = el.value.trim(); simpanDraf("fa_draf", draf); }
    if (d.sumber !== undefined) { const f = el.closest(".editOrder"); f.item[d.sumber].jenis = el.value; }
  });
  document.addEventListener("click", e => {
    if (e.target.closest("[data-undur]")) return history.length > 1 ? history.back() : (location.hash = "#/");
    const b = e.target.closest("[data-buanggambar]");
    if (b && dibuka() && confirm(t("Buang gambar tambahan?", "Remove the extra photos?"))) { delete drafKand.data.ulasan[b.dataset.buanggambar].lain; simpanKand(); semulaAdmin(); }
  });
  new MutationObserver(() => document.querySelectorAll(".editOrder .barisEdit").forEach(d => {
    if (d.querySelector("[data-sumber]")) return;
    const i = d.closest(".editOrder").item[d.dataset.n], kini = i.jenis || (drafStok.data.some(p => p.kod === i.kod) ? "stok" : "produk");
    d.querySelector(".dua").insertAdjacentHTML("afterend", `<label>Status<select data-sumber="${d.dataset.n}"><option value="stok" ${kini === "stok" ? "selected" : ""}>Ready stock</option><option value="produk" ${kini === "produk" ? "selected" : ""}>Pre-order</option></select></label>`);
    i.jenis = kini;
  })).observe($("#halaman"), { childList: true, subtree: true });
})();
