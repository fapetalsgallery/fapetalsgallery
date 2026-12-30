// Kalkulator kos pos, kadar boleh dikemas kini, "Cara order" dan susunan kategori / menu
(() => {
  // Anggaran Pos Laju [kg, Semenanjung, Semenanjung<->Sabah/Sarawak], poslajutracking.io (laman pihak ketiga, dikemas kini 2026-12-04)
  const LALAI = { tarikh: "2026-12-30", bahagi: 5000, baris: [[0.5, 7.82, 15.95], [1, 10.03, 21.66], [2, 14.44, 33.13], [3, 16.51, 50.63], [5, 20.65, 85.67], [10, 30.97, 173.19]] };
  const kadar = (d = TETAPAN) => d.kadarPos || LALAI;
  const zon = p => !/^\d{5}$/.test(p) ? "" : +p.slice(0, 2) >= 87 && +p.slice(0, 2) <= 98 ? "timur" : "sem";
  const borangKira = () => `<form id="kiraPos" class="kad" novalidate><h2>${t("Kira kos pos", "Shipping calculator")}</h2>
    <label>${t("Poskod (dari)", "Postcode (from)")}<input name="dari" inputmode="numeric" maxlength="5"></label><label>${t("Poskod (ke)", "Postcode (to)")}<input name="ke" inputmode="numeric" maxlength="5"></label>
    <label>${t("Berat (kg)", "Weight (kg)")}<input name="berat" inputmode="decimal"></label>
    <div class="dua">${[["p", t("Panjang (cm)", "Length (cm)")], ["l", t("Lebar (cm)", "Width (cm)")], ["tg", t("Tinggi (cm)", "Height (cm)")]].map(([n, l]) => `<label>${l}<input name="${n}" inputmode="decimal"></label>`).join("")}</div>
    <p data-hasil role="status"></p><button class="btn penuh">${t("Kira", "Check")}</button>
    <p><small>${t("Anggaran sahaja (kadar disemak", "Estimate only (rates checked")} ${esc(kadar().tarikh)}). ${t("Kedai akan sahkan harga sebenar.", "The shop confirms the final price.")}</small></p></form>`;
  function kiraPos(f) {
    const v = n => f.elements.namedItem(n).value.trim(), n = x => Number(v(x).replace(",", ".") || 0), hasil = f.querySelector("[data-hasil]"), k = kadar();
    const a = zon(v("dari")), b = zon(v("ke")), isipadu = n("p") * n("l") * n("tg") / k.bahagi, berat = Math.max(n("berat"), isipadu);
    if (!a || !b || !(berat > 0)) return hasil.textContent = t("Isi poskod 5 digit dan berat.", "Enter 5-digit postcodes and the weight.");
    if (a === "timur" && b === "timur") return hasil.textContent = t("Untuk kiriman dalam Sabah/Sarawak, sila WhatsApp kedai.", "For parcels within Sabah/Sarawak, please WhatsApp the shop.");
    const r = k.baris.find(x => x[0] >= berat);
    if (!r) return hasil.textContent = t("Berat melebihi jadual. Sila WhatsApp kedai.", "Over the table's weight limit. Please WhatsApp the shop.");
    hasil.innerHTML = `${t("Berat dicaj", "Charged weight")}: ${berat.toFixed(2)} kg${isipadu ? ` (${t("volumetrik", "volumetric")} ${isipadu.toFixed(2)})` : ""}<br><b>${t("Anggaran", "Estimate")}: ${rm(a === b ? r[1] : r[2])}</b>`;
  }
  const simpanD = () => simpanDraf("fa_draf", draf);
  const anak = (bekas, el) => bekas?.insertAdjacentHTML("beforeend", el);
  const senaraiSusun = (jenis, l) => l.map(([k, nama], i) => `<p class="jumlah"><span>${esc(nama)}</span><span><button type="button" class="ikon" data-naik="${jenis}" data-k="${esc(k)}" ${i ? "" : "disabled"}>↑</button></span></p>`).join("");
  const susunMenu = () => window.MENU_ADMIN || [];

  function lukisAdmin() {
    const bekas = $("#halaman h1")?.parentElement;
    if (!bekas) return;
    const h = location.hash;
    if (h === "#admin-h-hantar") {
      const k = kadar(draf.data), lama = (Date.now() - new Date(k.tarikh)) / 864e5 > 90;
      anak(bekas, `<div class="kad"><h2>${t("Kadar kurier", "Courier rates")}</h2>${lama ? `<p class="ralat">⚠️ ${t("Kadar tidak disemak lebih 90 hari. Semak laman kurier.", "Rates not checked for over 90 days. Check the courier's site.")}</p>` : ""}
        <p><a href="https://www.pos.com.my/send/domestic" target="_blank" rel="noopener">Pos Malaysia ↗</a></p>
        <label>${t("Tarikh disemak", "Date checked")}<input type="date" id="kTarikh" value="${esc(k.tarikh)}"></label><label>${t("Pembahagi volumetrik", "Volumetric divisor")}<input id="kBahagi" value="${k.bahagi}" inputmode="numeric"></label>
        <label>${t("Satu baris: had kg, Semenanjung RM, Sabah/Sarawak RM", "One per line: up to kg, Peninsular RM, Sabah/Sarawak RM")}<textarea id="kBaris" rows="7">${k.baris.map(r => r.join(", ")).join("\n")}</textarea></label>
        <button type="button" class="btn penuh" data-kadar>${t("Simpan kadar", "Save rates")}</button></div>` + borangKira());
    }
    if (h === "#admin-h-utama") {
      const c = draf.data.caraOrder || LANGKAH, kat = senaraiKategori(draf.data);
      anak(bekas, `<div class="kad"><h2>${t("Cara order (satu langkah satu baris)", "How to order (one step per line)")}</h2>${["ms", "en"].map(b => `<label>${b === "ms" ? "BM" : "English"}<textarea data-cara="${b}" rows="5">${esc((c[b] || []).join("\n"))}</textarea></label>`).join("")}</div>
        <div class="kad"><h2>${t("Susunan kategori Pre-order", "Pre-order category order")}</h2>${senaraiSusun("kat", kat.map(x => [x, x]))}</div>`);
    }
    if (h === "#admin-tetapan") anak(bekas, `<div class="kad"><h2>${t("Susunan menu admin", "Admin menu order")}</h2>${senaraiSusun("menu", susunMenu().map(m => [m[0], `${m[1]} ${t(m[2], m[3])}`]))}</div>`);
  }
  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (location.hash === "#/track") anak($("#halaman"), `<div class="sempit">${borangKira()}</div>`);
    if (location.hash.startsWith("#admin") && dibuka()) lukisAdmin();
  };
  const semulaKekal = () => { const y = scrollY; papar(); scrollTo(0, y); };
  document.addEventListener("submit", e => { if (e.target.id === "kiraPos") { e.preventDefault(); kiraPos(e.target); } });
  document.addEventListener("change", e => {
    const b = e.target.dataset.cara;
    if (!b || !dibuka()) return;
    draf.data.caraOrder = { ...(draf.data.caraOrder || LANGKAH), [b]: e.target.value.split("\n").map(x => x.trim()).filter(Boolean) }; simpanD();
  });
  document.addEventListener("click", e => {
    if (!dibuka()) return;
    const n = e.target.closest("[data-naik]");
    if (e.target.closest("[data-kadar]")) {
      const baris = $("#kBaris").value.trim().split("\n").map(l => l.split(/[,;\t]+/).map(x => Number(x.trim()))).sort((a, b) => a[0] - b[0]), bahagi = Number($("#kBahagi").value);
      if (!$("#kTarikh").value || !(bahagi > 0) || baris.some(r => r.length !== 3 || r.some(x => !(x > 0)))) return alert(t("Semak tarikh, pembahagi dan setiap baris kadar.", "Check the date, divisor and every rate line."));
      draf.data.kadarPos = { tarikh: $("#kTarikh").value, bahagi, baris }; simpanD(); alert(t("Kadar disimpan.", "Rates saved.")); return semulaKekal();
    }
    if (!n) return;
    const menu = n.dataset.naik === "menu", l = menu ? susunMenu().map(m => m[0]) : senaraiKategori(draf.data), i = l.indexOf(n.dataset.k);
    if (i < 1) return;
    [l[i - 1], l[i]] = [l[i], l[i - 1]];
    if (menu) { kew.tetapan = { ...kew.tetapan, menu: l, u: Date.now() }; simpanPeti(); } else { draf.data.susunKat = l; simpanD(); }
    semulaKekal();
  });
})();
