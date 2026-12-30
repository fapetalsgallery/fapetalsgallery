// Katalog (baris ringkas, kategori, kod, nama), kos tiada, kalendar pelanggan dan menu telefon
(() => {
  let kat = "", bulan = "";
  const sumber = s => s === "stok" ? drafStok.data : draf.data.produk;
  const simpanS = s => s === "stok" ? simpanDraf("fa_drafstok", drafStok) : simpanDraf("fa_draf", draf);
  const semua = () => [...drafStok.data, ...draf.data.produk];
  document.head.insertAdjacentHTML("beforeend", `<style>
  .produkAdmin[data-lipat] .ringkasRow{display:none}
  .produkAdmin[data-lipat]:not(.buka)>.ringkasRow{display:flex!important;align-items:center;justify-content:space-between;gap:10px;margin-top:4px}
  .ringkasRow img{width:46px;height:46px;object-fit:cover;border-radius:10px}.ringkasRow .gambar{width:46px;height:46px;margin:0}
  .produkAdmin[data-kat-sorok]{display:none!important}
  @media (max-width:899px){#butangMenu{bottom:auto!important;top:var(--atas,120px);left:0!important;border-radius:0 99px 99px 0;padding:8px 14px;width:auto}}
  </style>`);

  function katalog() {
    if (location.hash !== "#admin-produk" || !$("#cariProduk")) return;
    document.querySelectorAll(".produkAdmin[data-lipat]").forEach(k => {
      const n = k.querySelector("[data-nampak]");
      if (!n) return;
      const s = n.dataset.nampak, i = n.dataset.i, p = sumber(s)[i];
      if (!p) return;
      if (!k.querySelector(".ringkasRow")) {
        const g = k.querySelector("img.gambar, .gambar");
        k.querySelector("b").nextElementSibling.insertAdjacentHTML("beforebegin", `<span class="ringkasRow"><span>${esc(p.nama)} · ${t("Stok", "Qty")} ${esc((s === "stok" ? p.stok : p.baki) ?? "-")} · ${rm(p.harga)}</span>${g ? g.outerHTML : ""}</span>`);
        k.insertAdjacentHTML("beforeend", `<label>${t("Kod produk", "Product code")}<input data-kodbaru="${s}" data-i="${i}" value="${esc(p.kod)}"></label> <button type="button" class="btn" data-simpankad>💾 Save</button>`);
      }
      k.toggleAttribute("data-kat-sorok", !!kat && p.kat !== kat);
    });
    const kategori = [...new Set(draf.data.produk.map(p => p.kat))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (!$("#katProduk")) $("#cariProduk").insertAdjacentHTML("beforebegin", `<div id="katProduk" class="pilihan">${["", ...kategori].map(x => `<button type="button" class="${x === kat ? "btn" : "ikon"}" data-katpilih="${esc(x)}">${x ? esc(x) : t("Semua kategori", "All categories")}</button>`).join("")}</div>`);
  }

  // Item pesanan yang tiada harga kos
  function kosTiada() {
    document.querySelectorAll("#senaraiOrder details").forEach(d => {
      if (d.querySelector(".kosTiada")) return;
      const j = kew.jualan.find(x => x.id === d.querySelector('[data-o="padam"]')?.dataset.id), l = j?.item.filter(i => i.kos == null) || [];
      if (!l.length) return;
      d.querySelector("summary").insertAdjacentHTML("afterend", `<div class="kosTiada nota"><b>⚠️ ${t("Tiada costing", "No costing")}:</b> ${l.map(i => `[${esc(i.kod)}] ${esc(i.nama)}`).join(", ")}<br><a class="ikon" href="#admin-kos">${t("Semak di Kalkulator Kos", "Check in Cost Calculator")}</a> <button type="button" class="ikon" data-ambilkos="${j.id}">${t("Ambil kos terkini", "Fetch latest cost")}</button></div>`);
    });
  }

  // Kalendar tarikh diperlukan (admin sahaja)
  function kalendar() {
    if (location.hash !== "#admin-h-tarikh" || $("#kalPelanggan")) return;
    const h = $("#halaman h1");
    if (!h) return;
    bulan ||= isoTarikh(new Date()).slice(0, 7);
    const [y, m] = bulan.split("-").map(Number), mula = new Date(y, m - 1, 1).getDay(), hari = new Date(y, m, 0).getDate();
    const sel = Array.from({ length: mula }, () => "<div></div>").concat(Array.from({ length: hari }, (_, i) => {
      const tarikh = `${bulan}-${String(i + 1).padStart(2, "0")}`;
      return `<div style="border:1px solid #e9bfce;border-radius:8px;padding:3px;min-height:54px;overflow:hidden"><small>${i + 1}</small>${kew.jualan.filter(j => j.perlu === tarikh).map(j => `<button type="button" data-kalorder="${j.id}" style="display:block;width:100%;border:0;border-radius:6px;background:#fbe4ea;font-size:11px;margin-top:2px;cursor:pointer">${esc(j.nama)}</button>`).join("")}</div>`;
    }));
    h.insertAdjacentHTML("afterend", `<div class="kad" id="kalPelanggan"><b>${t("Kalendar pelanggan (admin sahaja)", "Customer calendar (admin only)")}</b><input type="month" id="kalBulan" value="${bulan}"><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;text-align:center">${["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"].map(x => `<small>${x}</small>`).join("")}${sel.join("")}</div></div>`);
  }

  document.addEventListener("change", e => {
    const el = e.target;
    if (!dibuka()) return;
    if (el.id === "kalBulan" && el.value) { bulan = el.value; $("#kalPelanggan").remove(); return kalendar(); }
    if (el.dataset.kodbaru) {
      const s = el.dataset.kodbaru, p = sumber(s)[el.dataset.i], lama = p.kod, baru = el.value.trim();
      if (baru === lama) return;
      if (!baru || semua().some(x => x !== p && x.kod.toLowerCase() === baru.toLowerCase())) { el.value = lama; return alert(t("Kod kosong atau sudah digunakan.", "Code is empty or already used.")); }
      p.kod = baru; simpanS(s);
      kew.jualan.forEach(j => { let ubah = false; j.item.forEach(i => { if (i.kod === lama) { i.kod = baru; ubah = true; } }); if (ubah) j.u = Date.now(); });
      (kew.kiraan || []).forEach(k => { if (k.kodProduk === lama) { k.kodProduk = baru; k.u = Date.now(); } });
      if (kew.kos[lama] !== undefined) { kew.kos[baru] = kew.kos[lama]; delete kew.kos[lama]; kew.kosU = { ...kew.kosU, [baru]: Date.now() }; }
      simpanPeti(); return semulaAdmin();
    }
    // Nama baharu turut dikemas kini pada pesanan
    if (el.dataset.pk === "nama" && el.dataset.ps) {
      const p = sumber(el.dataset.ps)[el.dataset.i], nama = el.value.trim();
      if (!p || !nama) return;
      let ubah = false;
      kew.jualan.forEach(j => j.item.forEach(i => { if (i.kod === p.kod && i.nama !== nama) { i.nama = nama; j.u = Date.now(); ubah = true; } }));
      if (ubah) simpanPeti();
    }
  });
  // Nama kategori borang Custom ikut perubahan
  document.addEventListener("change", e => {
    const lama = e.target.dataset?.namakat, baru = e.target.value?.trim();
    if (!lama || !baru) return;
    setTimeout(() => {
      if (draf.data.produk.some(p => p.kat === lama) || !draf.data.produk.some(p => p.kat === baru)) return;
      const peta = { ...draf.data.katCustom };
      for (const asal of ["Bunga Per Tangkai", "Daun", "Gaya Wrapping", "Add On"]) if ((peta[asal] || asal) === lama) { peta[asal] = baru; draf.data.katCustom = peta; simpanDraf("fa_draf", draf); }
    }, 0);
  }, true);

  let isiKira = null;
  document.addEventListener("click", e => {
    if (!dibuka()) return;
    const d = s => e.target.closest(s);
    if (d(".ringkasRow")) d(".produkAdmin").querySelector("b").click(); // tekan baris pun membuka butiran
    if (d("[data-katpilih]")) { kat = d("[data-katpilih]").dataset.katpilih; $("#katProduk").remove(); if (kat) $('[data-kod-pilih="*"]')?.click(); setTimeout(katalog, 0); }
    if (d("[data-simpankad]")) { document.activeElement?.blur(); setTimeout(() => $("#butangSimpan")?.click(), 50); }
    const c = d('.produkAdmin a[href="#admin-kos"]');
    if (c) { const kad = c.closest(".produkAdmin"), kod = kad.querySelector("b").textContent, p = semua().find(x => x.kod === kod); if (p) isiKira = { nama: p.nama, kodProduk: p.kod }; }
    if (d("[data-ambilkos]")) {
      const j = kew.jualan.find(x => x.id === d("[data-ambilkos]").dataset.ambilkos);
      j.item.forEach(i => { if (i.kos == null && kew.kos[i.kod] !== undefined) i.kos = kew.kos[i.kod]; });
      j.u = Date.now(); simpanPeti(); papar();
    }
    if (d("[data-kalorder]")) {
      const j = kew.jualan.find(x => x.id === d("[data-kalorder]").dataset.kalorder);
      document.body.insertAdjacentHTML("beforeend", `<div class="tingkap"><div><header>${esc(j.nama)}<button type="button" class="ikon" data-tutup>✕</button></header><section><p>${esc(j.no || "-")} · ${esc(j.tel || "-")}<br>${esc(j.alamat || "-")}<br>${t("Diperlukan", "Needed")}: ${esc(j.perlu)}<br>Event: ${esc(j.event || "-")}<br>${t("Nota", "Notes")}: ${esc(j.nota || "-")}</p>${j.item.map(i => `<p>${i.qty} x ${esc(i.nama)}</p>`).join("")}</section></div></div>`);
    }
  }, true);
  addEventListener("hashchange", () => {
    if (location.hash !== "#admin-kos" || !isiKira) return;
    const isi = isiKira; isiKira = null;
    setTimeout(() => { $('#halaman [data-m="baru"]')?.click(); setTimeout(() => { if (!edKira) return; Object.assign(edKira, isi); semulaKos(); $("#editorKira")?.scrollIntoView(); }, 50); }, 150);
  });
  let menunggu;
  new MutationObserver(() => { clearTimeout(menunggu); menunggu = setTimeout(() => { if (!dibuka()) return; katalog(); kosTiada(); kalendar(); }, 120); }).observe($("#halaman"), { childList: true, subtree: true });
})();
