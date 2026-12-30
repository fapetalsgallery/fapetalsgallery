// Payslip mengikut templat, dan sejarah semua perbelanjaan
(() => {
  const wang = n => Number(n || 0).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const TEKS = [["ic", "NRIC / Passport No."], ["akaun", "Bank Acc No."], ["bank", "Bank / Branch"], ["jawatan2", "Designation"]];
  const NOMBOR = [["hari", "Working days"], ["lewat", "Late hour (RM)"], ["cuti", "Unpaid leave (RM)"], ["kwspM", "EPF employer (RM)"], ["socsoM", "SOCSO employer (RM)"], ["eisM", "EIS employer (RM)"], ["skbbk", "SKBBK employee (RM)"], ["skbbkM", "SKBBK employer (RM)"], ["pcb", "PCB (RM)"], ["sebenar", "Actual amount paid (RM)"]];
  const gajiAsal = halamanGaji;
  halamanGaji = function () {
    const medan = `<p class="nota">${t("Butiran payslip. Kosongkan maklumat pekerja untuk guna yang disimpan sebelum ini.", "Payslip details. Leave employee details blank to reuse the saved ones.")}</p>
      ${TEKS.map(([k, l]) => `<label>${l}<input name="${k}"></label>`).join("")}${NOMBOR.map(([k, l]) => `<label>${l}<input name="${k}" inputmode="decimal" ${k === "hari" ? 'value="26"' : ""}></label>`).join("")}
      <label>Authorised by<input name="sah"></label>`;
    return gajiAsal().replace(/(<form id="slipBaru"[\s\S]*?)(<button class="btn penuh">)/, (m, a, b) => a + medan + b);
  };
  document.addEventListener("submit", e => {
    const f = e.target;
    if (f.id !== "slipBaru") return;
    const v = n => f.elements.namedItem(n)?.value.trim() || "", sebelum = new Set((kew.slip || []).map(s => s.id));
    const isi = Object.fromEntries([...TEKS, ["sah"]].map(([k]) => [k, v(k)])), angkaB = Object.fromEntries(NOMBOR.map(([k]) => [k, v(k) === "" ? 0 : nombor(v(k))]));
    if (Object.values(angkaB).some(n => !(n >= 0))) { e.preventDefault(); e.stopPropagation(); return alert(t("Masukkan nombor sahaja.", "Numbers only.")); }
    setTimeout(() => {
      const s = (kew.slip || []).find(x => !sebelum.has(x.id));
      if (!s) return;
      const staf = kew.staf.find(x => x.id === s.stafId) || {};
      for (const [k] of TEKS) { isi[k] = isi[k] || staf[k] || ""; staf[k] = isi[k]; }
      staf.u = s.u = Date.now();
      const majikan = angkaB.kwspM + angkaB.socsoM + angkaB.eisM + angkaB.skbbkM;
      Object.assign(s, isi, angkaB, majikan ? { majikan } : {});
      simpanPeti(); papar();
    }, 0);
  }, true);

  function lukisSlip(s) {
    const c = Object.assign(document.createElement("canvas"), { width: 1241, height: 1754 }), x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 1241, 1754); x.strokeStyle = "#b8437c";
    const kotak = (a, b, w, h, isi) => { if (isi) { x.fillStyle = "#fbe4ea"; x.fillRect(a, b, w, h); } x.lineWidth = 1.5; x.strokeRect(a, b, w, h); };
    const teks = (v, a, b, jajar = "left", tebal = 400, saiz = 19, lebar) => { x.fillStyle = "#111"; x.font = `${tebal} ${saiz}px Georgia, serif`; x.textAlign = jajar; x.fillText(String(v ?? ""), a, b, lebar); };
    const basic = s.asas, kasarS = kasar(s), tolak = potongan(s), bersih = kasarS - tolak;
    kotak(20, 20, 1200, 50, true); teks("FA PETALS GALLERY", 620, 55, "center", 700, 30);
    kotak(20, 70, 1200, 44, true); teks("SALARY SLIP", 340, 100, "center", 700, 22); teks(`MONTH :  ${s.bulan}`, 1200, 100, "right", 700, 22);
    kotak(20, 114, 650, 230); kotak(670, 114, 550, 230);
    [["EMPLOYEE NAME", s.nama], ["NRIC / PASS. NO", s.ic], ["BANK ACC NO", s.akaun], ["BANK / BRANCH", s.bank]].forEach(([a, b], i) => { teks(a, 40, 150 + i * 45); teks(": " + (b || "-"), 260, 150 + i * 45, "left", 700, 19, 400); });
    [["BASIC", wang(basic)], ["PER DAY", wang(basic / (s.hari || 26))], ["PER HOUR", wang(basic / (s.hari || 26) / 8)], ["DESIGNATION", s.jawatan2 || s.jawatan || "-"]].forEach(([a, b], i) => { teks(a, 695, 150 + i * 45); teks(": " + b, 960, 150 + i * 45, "left", 700, 19, 250); });
    const lajur = [20, 320, 420, 520, 670, 940, 1080, 1220];
    ["SALARY", "UNIT", "RATE", "AMOUNT", "DEDUCTIONS", "EMPLOYEE", "EMPLOYER"].forEach((h, i) => { kotak(lajur[i], 344, lajur[i + 1] - lajur[i], 44, true); teks(h, (lajur[i] + lajur[i + 1]) / 2, 373, "center", 700, 18); });
    const kiri = [["WORKING DAYS", s.hari || 26, ""], ["BASIC", "", wang(basic)], ...(s.elaun ? [["ALLOWANCE", "", wang(s.elaun)]] : []), ...(s.ot ? [["OVERTIME", "", wang(s.ot)]] : [])];
    const kanan = [["EPF", s.kwsp, s.kwspM], ["SOCSO", s.socso, s.socsoM], ["SOCSO EIS", s.eis, s.eisM], ["LATE HOUR", s.lewat], ["UNPAID LEAVE", s.cuti], ["SKBBK", s.skbbk, s.skbbkM], ["PCB", s.pcb], ["OTHERS", s.lain]];
    for (let i = 0; i < 8; i++) {
      const y = 388 + i * 35; lajur.slice(0, -1).forEach((a, n) => kotak(a, y, lajur[n + 1] - a, 35));
      if (kiri[i]) { teks(kiri[i][0], 40, y + 24); teks(kiri[i][1], 370, y + 24, "center", 700); teks(kiri[i][2], 655, y + 24, "right", 700); }
      if (kanan[i]) { teks(kanan[i][0], 690, y + 24); if (kanan[i][1]) teks(wang(kanan[i][1]), 1065, y + 24, "right", 700); if (kanan[i][2]) teks(wang(kanan[i][2]), 1205, y + 24, "right", 700); }
    }
    kotak(20, 668, 500, 42); kotak(520, 668, 150, 42); kotak(670, 668, 270, 42); kotak(940, 668, 140, 42); kotak(1080, 668, 140, 42);
    teks("GROSS PAY", 505, 696, "right", 700); teks(wang(kasarS), 655, 696, "right", 700); teks("TOTAL DEDUCTIONS", 690, 696, "left", 700); teks(wang(tolak), 1065, 696, "right", 700); teks(wang(s.majikan), 1205, 696, "right", 700);
    kotak(20, 710, 325, 100); kotak(345, 710, 325, 100); kotak(670, 710, 270, 100, true); kotak(940, 710, 280, 100, true);
    teks("Authorised by :", 182, 735, "center"); if (imejTanda?.complete && imejTanda.width) { const k = Math.min(200 / imejTanda.width, 45 / imejTanda.height); x.drawImage(imejTanda, 182 - imejTanda.width * k / 2, 742, imejTanda.width * k, imejTanda.height * k); } teks(s.sah, 182, 795, "center"); teks("Received by :", 507, 735, "center"); teks("NET PAY", 805, 770, "center", 700, 28); teks(wang(bersih), 1205, 770, "right", 700, 30);
    kotak(940, 810, 280, 42); teks("ACTUAL AMOUNT", 920, 838, "right", 700, 17); teks(wang(s.sebenar || bersih), 1205, 838, "right", 700);
    return c;
  }
  window.lukisSlip = lukisSlip;
  document.addEventListener("click", e => {
    const b = e.target.closest('[data-u="slip"], [data-u="kongsislip"]');
    if (!b || !dibuka()) return;
    e.stopPropagation();
    const s = kew.slip.find(x => x.id === b.dataset.id);
    keluarFail(`payslip-${s.bulan}-${s.nama.replace(/[^\w]+/g, "-")}.pdf`, pdfGambar([lukisSlip(s)]), b.dataset.u === "kongsislip");
  }, true);

  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (location.hash !== "#admin-kewangan" || !dibuka()) return;
    const bulan = [...new Set(kew.belian.map(x => x.tarikh.slice(0, 7)))].sort().reverse(), jum = l => l.reduce((a, x) => a + x.jumlah, 0);
    $("#halaman h1")?.parentElement.insertAdjacentHTML("beforeend", `<h2>${t("Semua perbelanjaan lepas", "All past expenses")} (${rm(jum(kew.belian))})</h2>${bulan.map(b => { const l = kew.belian.filter(x => x.tarikh.startsWith(b)).sort((a, z) => z.tarikh.localeCompare(a.tarikh)); return `<details class="kad kumpulan"><summary><b>${b}</b> · ${rm(jum(l))}</summary>${l.map(x => `<p class="jumlah"><span>${esc(x.tarikh)} · ${esc(x.nama)} x${x.qty}</span><span>${rm(x.jumlah)}</span></p>`).join("")}</details>`; }).join("") || `<p>${t("Tiada rekod.", "No records.")}</p>`}`);
  };
})();

// Tandatangan, View, ringkasan dan kalkulator payroll; susunan Finance; status produk
let imejTanda = null;
(() => {
  const muatTanda = () => { const d = kew?.tetapan?.tanda; if (d && imejTanda?.src !== d) { imejTanda = new Image(); imejTanda.src = d; } else if (!d) imejTanda = null; };
  const simpanTanda = d => { kew.tetapan = { ...kew.tetapan, tanda: d, u: Date.now() }; simpanPeti(); muatTanda(); papar(); };
  const jum = (l, f) => l.reduce((a, x) => a + (f(x) || 0), 0);
  function gaji() {
    const bekas = $("#slipBaru")?.parentElement || $("#stafBaru")?.parentElement;
    if (!bekas) return;
    const l = (kew.slip || []).filter(s => s.bulan === bulanGaji), k = (a, b) => `<div class="kad"><small>${a}</small><b>${b}</b></div>`;
    $("#stafBaru").insertAdjacentHTML("beforebegin", `<div class="kadRingkas">${k("Total Employees", (kew.staf || []).length)}${k("Total Gross Salary", rm(jum(l, kasar)))}${k("Total Net Salary", rm(jum(l, s => kasar(s) - potongan(s))))}${k("EPF (employee + employer)", rm(jum(l, s => s.kwsp + (s.kwspM || 0))))}${k("SOCSO", rm(jum(l, s => s.socso + (s.socsoM || 0))))}${k("EIS", rm(jum(l, s => s.eis + (s.eisM || 0))))}${k("Total Employer Cost", rm(jum(l, s => kasar(s) + (s.majikan || 0))))}</div>`);
    bekas.classList.add("gajiGrid");
    $("#stafBaru").insertAdjacentHTML("beforebegin", `<div id="kiraGaji"><div class="kad"><h2>${t("Kalkulator lewat & cuti", "Late & unpaid leave calculator")}</h2><label>${t("Staf", "Staff")}<select id="kStaf">${(kew.staf || []).map(s => `<option value="${s.asas}">${esc(s.nama)}</option>`).join("")}</select></label><div class="dua"><label>${t("Jam lewat", "Late hours")}<input id="kJam" inputmode="decimal"></label><label>${t("Hari cuti tanpa gaji", "Unpaid days")}<input id="kHari" inputmode="decimal"></label></div><p id="kHasil"></p><button type="button" class="btn penuh" data-isi>${t("Isi dalam payslip", "Fill into payslip")}</button></div>
      <div class="kad"><h2>${t("Tandatangan pelulus", "Authorised signature")}</h2>${kew.tetapan?.tanda ? `<img src="${esc(kew.tetapan.tanda)}" alt="" style="max-width:100%">` : ""}<canvas id="padTanda" width="300" height="100" style="width:100%;border:1px dashed #b8437c;touch-action:none"></canvas><button type="button" class="ikon" data-tanda="simpan">${t("Simpan lukisan", "Save drawing")}</button> <button type="button" class="ikon" data-tanda="buang">${t("Buang", "Remove")}</button><label>${t("atau muat naik gambar", "or upload a photo")}<input type="file" accept="image/*" id="failTanda"></label></div></div>`);
    document.querySelectorAll('[data-u="slip"]').forEach(b => b.insertAdjacentHTML("beforebegin", `<button type="button" class="ikon" data-papar="${b.dataset.id}">👁️ View</button> `));
  }
  const kira = () => { const a = +$("#kStaf")?.value || 0, lewat = a / 26 / 8 * (nombor($("#kJam").value || "0") || 0), cuti = a / 26 * (nombor($("#kHari").value || "0") || 0); $("#kHasil").textContent = `Late hour: ${rm(lewat)} · Unpaid leave: ${rm(cuti)}`; return [lewat, cuti]; };
  let lukis = false, dilukis = false;
  const titik = e => { const c = e.target, r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  document.addEventListener("pointerdown", e => { if (e.target.id !== "padTanda") return; lukis = dilukis = true; const x = e.target.getContext("2d"); x.lineWidth = 2; x.beginPath(); x.moveTo(...titik(e)); });
  document.addEventListener("pointermove", e => { if (!lukis || e.target.id !== "padTanda") return; const x = e.target.getContext("2d"); x.lineTo(...titik(e)); x.stroke(); });
  document.addEventListener("pointerup", () => { lukis = false; });
  document.addEventListener("input", e => { if (["kJam", "kHari", "kStaf"].includes(e.target.id)) kira(); });
  document.addEventListener("change", e => {
    if (e.target.id !== "failTanda" || !dibuka() || !e.target.files[0]) return;
    const i = new Image();
    i.onload = () => { const k = Math.min(1, 300 / i.width), c = Object.assign(document.createElement("canvas"), { width: i.width * k, height: i.height * k }); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); simpanTanda(c.toDataURL("image/png")); };
    i.src = URL.createObjectURL(e.target.files[0]);
  });
  document.addEventListener("click", e => {
    if (!dibuka()) return;
    const d = s => e.target.closest(s);
    if (d("[data-isi]") && $("#slipBaru")) { const [l, c] = kira(), f = $("#slipBaru").elements; f.namedItem("lewat").value = l.toFixed(2); f.namedItem("cuti").value = c.toFixed(2); const o = [...f.namedItem("staf").options][$("#kStaf").selectedIndex]; if (o) f.namedItem("staf").value = o.value; }
    if (d("[data-tanda]")) { if (d("[data-tanda]").dataset.tanda === "buang") simpanTanda(""); else if (dilukis) { dilukis = false; simpanTanda($("#padTanda").toDataURL("image/png")); } }
    if (d("[data-papar]")) { const s = kew.slip.find(x => x.id === d("[data-papar]").dataset.papar); document.body.insertAdjacentHTML("beforeend", `<div class="tingkap"><div style="max-width:900px"><header>Payslip<button type="button" class="ikon" data-tutup>✕</button></header><section><img src="${lukisSlip(s).toDataURL("image/jpeg", .9)}" alt="Payslip"></section></div></div>`); }
    if (d("[data-lompat]")) document.querySelectorAll("#halaman h2")[d("[data-lompat]").dataset.lompat].scrollIntoView({ behavior: "smooth" });
    // Edit rekod perbelanjaan lama
    if (d("[data-belanja]")) { const x = kew.belian.find(y => y.id === d("[data-belanja]").dataset.belanja), p = d("[data-belanja]").closest("p"); p.outerHTML = `<form class="editBelanja" data-id="${x.id}"><label>${t("Tarikh", "Date")}<input type="date" name="tarikh" value="${x.tarikh}" required></label><label>${t("Perkara", "Description")}<input name="nama" value="${esc(x.nama)}" required></label><div class="dua"><label>${t("Kuantiti", "Quantity")}<input name="qty" value="${x.qty}" inputmode="decimal"></label><label>${t("Jumlah (RM)", "Amount (RM)")}<input name="jumlah" value="${x.jumlah}" inputmode="decimal"></label></div><button class="btn penuh">Save</button></form>`; }
  });
  document.addEventListener("submit", e => {
    const f = e.target;
    if (!f.classList.contains("editBelanja")) return;
    e.preventDefault();
    const v = n => f.elements.namedItem(n).value.trim(), qty = nombor(v("qty")), jumlah = nombor(v("jumlah"));
    if (!(qty > 0) || !(jumlah >= 0)) return alert(t("Masukkan nombor sahaja.", "Numbers only."));
    Object.assign(kew.belian.find(x => x.id === f.dataset.id), { tarikh: v("tarikh"), nama: v("nama"), qty, jumlah, u: Date.now() });
    simpanPeti(); papar();
  });
  // Katalog: butiran hanya dibuka bila kod ditekan; status boleh ditukar
  const terbuka = new Set();
  function katalog() {
    document.querySelectorAll(".produkAdmin:not([data-lipat])").forEach(k => {
      const kod = k.querySelector("b").textContent, n = k.querySelector("[data-nampak]");
      k.dataset.lipat = kod; k.classList.toggle("buka", terbuka.has(kod));
      if (n) n.parentElement.insertAdjacentHTML("afterend", `<p><button type="button" class="btn putih penuh" data-status="${n.dataset.nampak}" data-i="${n.dataset.i}">🔁 ${n.dataset.nampak === "stok" ? t("Tukar kepada Pre-order", "Change to Pre-order") : t("Tukar kepada Ready stock", "Change to Ready stock")}</button></p>`);
    });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-status]"), k = e.target.closest(".produkAdmin[data-lipat]");
    if (b && dibuka()) {
      const stok = b.dataset.status === "stok", dari = stok ? drafStok.data : draf.data.produk, p = dari[b.dataset.i];
      if (!confirm(`${t("Tukar status", "Change status of")} ${p.kod}?`)) return;
      dari.splice(b.dataset.i, 1);
      if (stok) draf.data.produk.push({ ...p, kat: p.kat === "Ready Stock" ? "Lain-lain" : p.kat, baki: p.stok });
      else drafStok.data.unshift({ ...p, kat: "Ready Stock", stok: p.baki || 0 });
      simpanDraf("fa_draf", draf); simpanDraf("fa_drafstok", drafStok); semulaAdmin();
    } else if (k && (e.target === k || e.target.tagName === "B")) { k.classList.toggle("buka") ? terbuka.add(k.dataset.lipat) : terbuka.delete(k.dataset.lipat); }
  });
  new MutationObserver(() => { if (location.hash === "#admin-produk") katalog(); }).observe($("#halaman"), { childList: true, subtree: true });
  document.head.insertAdjacentHTML("beforeend", `<style>.produkAdmin[data-lipat]:not(.buka){cursor:pointer}.produkAdmin[data-lipat]:not(.buka)>*:not(b){display:none}
  @media (min-width:1000px){#halaman .gajiGrid{max-width:none;display:grid;grid-template-columns:2fr 1fr;gap:0 20px;align-items:start}.gajiGrid>*{grid-column:1;min-width:0}.gajiGrid>h1,.gajiGrid>.kadRingkas{grid-column:1/-1}.gajiGrid>#kiraGaji{grid-column:2;grid-row:3/span 40}}</style>`);
  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (!dibuka()) return;
    muatTanda();
    if (location.hash === "#admin-gaji") gaji();
    if (location.hash === "#admin-kewangan") {
      document.querySelectorAll("#halaman details.kumpulan").forEach(d => d.querySelectorAll("p.jumlah").forEach((p, i) => {
        const x = kew.belian.filter(y => y.tarikh.startsWith(d.querySelector("summary b").textContent)).sort((a, z) => z.tarikh.localeCompare(a.tarikh))[i];
        if (x) p.insertAdjacentHTML("beforeend", ` <button type="button" class="ikon" data-belanja="${x.id}">✏️</button>`);
      }));
      const h = [...document.querySelectorAll("#halaman h2")];
      $("#halaman h1")?.insertAdjacentHTML("afterend", `<div class="pilihan">${h.map((x, i) => `<button type="button" class="ikon" data-lompat="${i}">${esc(x.textContent.replace(/ \(RM.*\)/, ""))}</button>`).join("")}</div>`);
    }
  };
})();
