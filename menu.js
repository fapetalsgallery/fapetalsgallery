// Menu baharu, halaman kandungan, ringkasan dashboard dan rupa log masuk
(() => {
  const L = (ms, en) => t(ms, en);
  // [laluan, ikon, BM, EN] mengikut susunan menu
  const MENU = [["admin", "📊", "Dashboard", "Dashboard"], ["admin-order", "🧾", "Pesanan", "Orders"], ["admin-tempahan", "🔔", "Peringatan", "Reminders"], ["admin-pelanggan", "👤", "Pelanggan", "Customers"],
    ["admin-produk", "🌷", "Katalog", "Catalogue"], ["admin-bahan", "📦", "Inventori", "Inventory"], ["admin-kos", "🧮", "Kalkulator Kos", "Cost Calculator"], ["admin-d-sh", "📝", "Sebut harga", "Quotation"], ["admin-d-inv", "📄", "Invois", "Invoices"], ["admin-d-resit", "✅", "Resit", "Receipts"], ["admin-pekerja", "👥", "Pekerja", "Employees"], ["admin-gaji", "💵", "Gaji", "Payroll"], ["admin-kewangan", "💰", "Kewangan", "Finance"],
    ["admin-h-utama", "🏠", "Muka depan", "Homepage"], ["admin-h-blok", "🧩", "Blok kandungan / promo", "Content / promo blocks"], ["admin-h-tarikh", "📅", "Tarikh tempahan", "Booking dates"], ["admin-h-ulasan", "⭐", "Ulasan", "Reviews"], ["admin-h-faq", "❓", "FAQ & Terma", "FAQ & Terms"], ["admin-h-hantar", "🚚", "Penghantaran & Jejak", "Shipping & Track Order"],
    ["admin-media", "🖼️", "Media", "Media"], ["admin-sync", "🔄", "Sync & backup", "Sync & backup"], ["admin-tetapan", "⚙️", "Tetapan", "Settings"]];
  const kumpulan = teks => [["utama", /Muka depan|Homepage/i], ["tarikh", /Tarikh tempahan|Booking date/i], ["hantar", /pos|postage|shipping/i], ["kat", /Kategori Pre-order|Pre-order categor/i], ["tambah", /Tambah item|Add a new/i], ["edit", /Edit atau padam|Edit or delete/i], ["stok", /Ready stock/i], ["ulasan", /Ulasan|review/i], ["faq", /FAQ/i]].find(([, r]) => r.test(teks))?.[0] || "blok";
  const anak = el => [...el.children].flatMap(c => c.tagName === "DIV" && !c.classList.contains("kad") && c.querySelector(":scope > h2") ? anak(c) : [c]);
  // Pecahkan halaman Kedai lama kepada kumpulan mengikut tajuk
  function pecah(akar) {
    const h = akar.querySelector("h2");
    if (!h) return [];
    let bekas = h.parentElement;
    while (bekas !== akar && bekas.parentElement !== akar && !bekas.matches(".sempit")) bekas = bekas.parentElement;
    let g = "asas";
    return anak(bekas).map(el => { if (el.tagName === "H2") g = kumpulan(el.textContent); return [el.querySelector?.("[data-terbit]") || el.matches("[data-terbit]") ? "terbit" : g, el]; });
  }
  document.head.insertAdjacentHTML("beforeend", `<style>
  #menuTepi{background:#fdf6ec!important}
  .kadRingkas{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}.kadRingkas .kad{margin:0}.kadRingkas b{display:block;font-size:22px}
  .logMasukKad{background:#fbe4ea;border-radius:18px 18px 0 0;text-align:center;padding:22px}.logMasukKad img{width:130px;height:130px;object-fit:contain;border-radius:50%;background:#fff}
  /* Tepi renda beralun antara ruang pink dan borang putih */
  .logMasukKad{position:relative;margin-bottom:0!important}
  .logMasukKad::after{content:"";position:absolute;left:0;right:0;top:calc(100% - 1px);height:22px;z-index:1;pointer-events:none;
    background:radial-gradient(circle at 50% 5px,#fff 2.5px,transparent 3.5px),radial-gradient(circle at 25% 11px,#fff 1.5px,transparent 2.5px),radial-gradient(circle at 75% 11px,#fff 1.5px,transparent 2.5px),radial-gradient(circle at 50% 0,#fbe4ea 20px,transparent 21px);
    background-size:36px 22px;background-repeat:round no-repeat}
  .logMasukKad+#masuk{margin-top:0;border-top:0;border-radius:0 0 18px 18px;padding-top:36px;background:#fff}
  </style>`);

  function ringkas() {
    const hari = isoTarikh(new Date()), jumlahJ = j => Math.max(0, j.item.reduce((s, i) => s + i.qty * i.harga, 0) - (j.diskaun || 0)) + (j.pos || 0);
    const bulan = ringkasBulan(hari.slice(0, 7)), tahun = Array.from({ length: 12 }, (_, i) => ringkasBulan(`${hari.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`).sales).reduce((a, b) => a + b, 0);
    const akan = kew.jualan.filter(j => j.perlu >= hari && j.status !== "selesai").sort((a, b) => a.perlu.localeCompare(b.perlu));
    const kad = (a, b) => `<div class="kad"><small>${a}</small><b>${b}</b></div>`;
    return `<div class="kadRingkas">${kad(L("Pesanan hari ini", "Orders today"), rm(kew.jualan.filter(j => j.tarikh === hari).reduce((s, j) => s + jumlahJ(j), 0)))}
      ${kad(L("Sales bulan ini", "Sales this month"), rm(bulan.sales))}${kad(L("Sales tahun ini", "Sales this year"), rm(tahun))}${kad(L("Pesanan akan datang", "Upcoming orders"), akan.length)}
      ${kad(L("Kos barang bulan ini", "Cost this month"), rm(bulan.kosJual))}${kad(L("Untung bersih", "Net profit"), rm(bulan.bersih))}${kad(L("Margin", "Margin"), bulan.sales ? (bulan.bersih / bulan.sales * 100).toFixed(1) + "%" : "-")}
      ${kad(L("Jumlah pelanggan", "Total customers"), new Set(kew.jualan.map(j => (j.tel || j.nama || "").trim().toLowerCase()).filter(Boolean)).size)}</div>
      ${akan.length ? `<div class="kad"><b>${L("Pesanan akan datang", "Upcoming orders")}</b>${akan.slice(0, 5).map(j => `<p>${esc(j.perlu)} · ${esc(j.nama)} · ${rm(jumlahJ(j))}</p>`).join("")}</div>` : ""}`;
  }

  const paparAsal = papar;
  papar = function () {
    paparAsal();
    const h = location.hash.slice(1);
    if (!h.startsWith("admin")) return;
    if (!dibuka()) {
      if ($("#masuk") && !$(".logMasukKad")) $("#masuk").insertAdjacentHTML("beforebegin", `<div class="logMasukKad"><img src="logo.png" alt="FA Petals Gallery"><p><b>FA PETALS GALLERY · ADMIN</b></p></div>`);
      return;
    }
    const nav = $("#halaman [data-kunci-akaun]")?.parentElement;
    if (!nav) return;
    const keluar = nav.querySelector("[data-kunci-akaun]");
    const susunan = kew?.tetapan?.menu || [], kedudukan = x => (susunan.indexOf(x[0]) + 1) || 999;
    window.MENU_ADMIN = [...MENU].sort((x, y) => kedudukan(x) - kedudukan(y));
    for (const [laluan, ikon, ms, en] of window.MENU_ADMIN) {
      const a = nav.querySelector(`a[href="#${laluan}"]`) || Object.assign(document.createElement("a"), { className: "ikon", href: "#" + laluan });
      a.textContent = `${ikon} ${L(ms, en)}`;
      nav.insertBefore(a, keluar);
    }
    const tajuk = x => { const el = $("#halaman h1"); if (el) el.textContent = x; };
    const halaman = /^admin-h-(\w+)$/.exec(h)?.[1];
    if (h === "admin" || halaman) {
      for (const [g, el] of pecah($("#halaman"))) {
        const tunjuk = halaman ? g === halaman || g === "terbit" : false;
        if (!tunjuk && !el.contains(nav) && el.tagName !== "H1") el.style.display = "none";
      }
      // Medan pengumuman / promosi dipindahkan dari Muka depan ke halaman Content / promo
      const promo = '[data-utama^="pengumuman"]';
      if (halaman === "utama") document.querySelectorAll(`#halaman ${promo}`).forEach(el => el.closest("label").remove());
      if (halaman === "blok") {
        const s = document.createElement("div"), kad = Object.assign(document.createElement("div"), { className: "kad" });
        s.innerHTML = editorUtama();
        kad.append(...[...s.querySelectorAll(promo)].map(el => el.closest("label")));
        $("#halaman h1")?.insertAdjacentElement("afterend", kad);
      }
      const item = MENU.find(m => m[0] === h);
      tajuk(L(item[2], item[3]));
      if (!halaman) $("#halaman h1")?.insertAdjacentHTML("afterend", ringkas() + ringkasanAdmin());
    }
    if (h === "admin-sync") $("#halaman h1")?.parentElement.insertAdjacentHTML("beforeend", kotakImport());
    if (h === "admin-produk") {
      const s = document.createElement("div");
      s.innerHTML = admin();
      const bahagian = pecah(s).filter(([g]) => g === "kat" || g === "edit").map(([, el]) => el);
      const bekas = document.createElement("details");
      bekas.className = "kad tetap";
      bekas.innerHTML = `<summary><b>${L("Kategori Pre-order · Edit atau padam item", "Pre-order categories · Edit or delete items")}</b></summary>`;
      bekas.append(...bahagian);
      $("#halaman h1")?.parentElement.append(bekas);
      lukisItemAdmin();
    }
    if (h === "admin-bahan" || h === "admin-stokproduk") {
      document.querySelectorAll('#halaman .pilih2 a[href="#admin-bahan"]').forEach(a => { a.textContent = L("Bahan", "Materials"); });
      if (h === "admin-bahan") tajuk(L("Bahan", "Materials"));
    }
  };
})();
