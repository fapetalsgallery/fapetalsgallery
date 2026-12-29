// Susun atur kiri-kanan pada skrin lebar, butiran di sebelah kanan, butang Lihat dalam Pesanan
(() => {
  // laluan: elemen yang memulakan lajur senarai
  const BELAH = { "#admin-order": () => [...document.querySelectorAll("#halaman h2")].find(h => /Senarai pesanan|Order list/i.test(h.textContent)),
    "#admin-bahan": () => $("#bahanForm")?.nextElementSibling,
    "#admin-kos": () => $("#cariKos"), "#admin-produk": () => $("#cariProduk")?.previousElementSibling };
  document.head.insertAdjacentHTML("beforeend", `<style>
  @media (min-width:1000px){
    #halaman .belah{max-width:none!important;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 20px;align-items:start}
    .belah>h1,.belah>.pilih2:first-child{grid-column:1/-1}
    .lajur{min-width:0}
    #halaman details.butiran[open]::details-content{position:fixed;z-index:110;top:max(14px,var(--atas,0px));right:14px;bottom:80px;width:calc((100vw - 270px)/2);overflow:auto;background:#fff;border:2px solid #e9bfce;border-radius:16px;padding:16px;box-shadow:0 8px 30px rgba(43,34,38,.18)}
    #halaman .separuh:not(.belah):not(.lajur){margin-left:0!important;max-width:calc((100vw - 310px)/2)!important}
    details.butiran[open]{border-color:#b8437c;background:#fbe4ea}
  }
  .tabLajur{display:none}
  @media (max-width:999px){.tabLajur{display:grid;position:sticky;top:0;z-index:20;background:#fdf6ec;padding:8px 0}.belah:not(.tunjukBorang)>.lajur.borang,.belah.tunjukBorang>.lajur.senarai{display:none}}
  </style>`);
  document.addEventListener("click", e => {
    const tab = e.target.closest("[data-tab]"), ubah = e.target.closest('[data-m^="edit"], [data-m^="salin"], [data-m="baru"], [data-plg]');
    const b = (tab || ubah) && $("#halaman .belah");
    if (b) b.classList.toggle("tunjukBorang", tab ? tab.dataset.tab === "borang" : true);
    if (ubah) sessionStorage.setItem("fa_tab", "borang");
    if (tab) sessionStorage.setItem("fa_tab", tab.dataset.tab);
  }, true);
  addEventListener("hashchange", () => { if (location.hash !== "#admin-order") sessionStorage.removeItem("fa_tab"); });
  // Popup tidak melebihi header website
  const atas = () => document.documentElement.style.setProperty("--atas", Math.max(0, document.querySelector("header")?.getBoundingClientRect().bottom || 0) + 8 + "px");
  addEventListener("scroll", atas, { passive: true }); addEventListener("resize", atas); document.addEventListener("toggle", atas, true);
  // Hanya satu butiran dibuka pada satu masa
  document.addEventListener("toggle", e => {
    const d = e.target;
    if (d.open && d.matches("details.butiran") && innerWidth >= 1000) document.querySelectorAll("details.butiran[open]").forEach(x => { if (x !== d && !x.querySelector(".editOrder")) x.open = false; });
  }, true);
  function susun() {
    if (!location.hash.startsWith("#admin") || !dibuka()) return;
    document.querySelectorAll("#halaman details.kad:not(.kumpulan):not(.tetap):not(.butiran)").forEach(d => d.classList.add("butiran"));
    document.querySelectorAll('#senaraiOrder [data-d="muat"]').forEach(b => {
      if (b.previousElementSibling?.matches("[data-lihat]")) return;
      b.insertAdjacentHTML("beforebegin", `<button type="button" class="ikon" data-lihat data-jenis="${b.dataset.jenis}" data-id="${b.dataset.id}">👁️ ${t("Lihat", "View")}</button>`);
    });
    if (!BELAH[location.hash]) document.querySelectorAll("#halaman details.butiran").forEach(d => d.parentElement.classList.add("separuh"));
    const mula = BELAH[location.hash]?.();
    if (!mula || mula.closest(".belah")) return;
    const bekas = mula.parentElement, semua = [...bekas.children], n = semua.indexOf(mula);
    const kiri = Object.assign(document.createElement("div"), { className: "lajur" }), kanan = kiri.cloneNode();
    const atas = x => x.tagName === "H1" || (x.matches(".pilih2") && x === semua[0]);
    // Pesanan: senarai di kiri, supaya butiran terbuka di kanannya
    const senarai = semua.slice(n), borang = semua.slice(0, n).filter(x => !atas(x));
    const pesanan = location.hash === "#admin-order";
    kiri.append(...(pesanan ? senarai : borang)); kanan.append(...(pesanan ? borang : senarai));
    (pesanan ? kiri : kanan).classList.add("senarai"); (pesanan ? kanan : kiri).classList.add("borang");
    const tab = Object.assign(document.createElement("div"), { className: "tabLajur pilih2" });
    tab.innerHTML = `<button type="button" class="btn putih" data-tab="borang">➕ ${t("Borang", "Form")}</button><button type="button" class="btn putih" data-tab="senarai">📋 ${t("Senarai", "List")}</button>`;
    bekas.append(tab, kiri, kanan); bekas.classList.add("belah");
    bekas.classList.toggle("tunjukBorang", sessionStorage.getItem("fa_tab") === "borang");
  }
  let menunggu;
  new MutationObserver(() => { clearTimeout(menunggu); menunggu = setTimeout(susun, 60); }).observe($("#halaman"), { childList: true, subtree: true });
})();
