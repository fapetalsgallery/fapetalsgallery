// Payslip mengikut templat, dan sejarah semua perbelanjaan
(() => {
  const wang = n => Number(n || 0).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const TEKS = [["ic", "NRIC / Passport No."], ["akaun", "Bank Acc No."], ["bank", "Bank / Branch"], ["jawatan2", "Designation"]];
  const NOMBOR = [["hari", "Working days"], ["lewat", "Late hour (RM)"], ["cuti", "Unpaid leave (RM)"], ["kwspM", "EPF employer (RM)"], ["socsoM", "SOCSO employer (RM)"], ["eisM", "EIS employer (RM)"], ["sebenar", "Actual amount paid (RM)"]];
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
      const majikan = angkaB.kwspM + angkaB.socsoM + angkaB.eisM;
      Object.assign(s, isi, angkaB, majikan ? { majikan } : {});
      simpanPeti(); papar();
    }, 0);
  }, true);

  function lukisSlip(s) {
    const c = Object.assign(document.createElement("canvas"), { width: 1241, height: 1754 }), x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 1241, 1754); x.strokeStyle = "#111";
    const kotak = (a, b, w, h, isi) => { if (isi) { x.fillStyle = "#c4c4c4"; x.fillRect(a, b, w, h); } x.lineWidth = 1.5; x.strokeRect(a, b, w, h); };
    const teks = (v, a, b, jajar = "left", tebal = 400, saiz = 19, lebar) => { x.fillStyle = "#111"; x.font = `${tebal} ${saiz}px Georgia, serif`; x.textAlign = jajar; x.fillText(String(v ?? ""), a, b, lebar); };
    const basic = s.asas, kasarS = kasar(s), tolak = potongan(s), bersih = kasarS - tolak;
    kotak(20, 20, 1200, 50); teks("FA PETALS GALLERY", 620, 55, "center", 700, 30);
    kotak(20, 70, 1200, 44, true); teks("SALARY SLIP", 340, 100, "center", 700, 22); teks(`MONTH :  ${s.bulan}`, 1200, 100, "right", 700, 22);
    kotak(20, 114, 650, 230); kotak(670, 114, 550, 230);
    [["EMPLOYEE NAME", s.nama], ["NRIC / PASS. NO", s.ic], ["BANK ACC NO", s.akaun], ["BANK / BRANCH", s.bank]].forEach(([a, b], i) => { teks(a, 40, 150 + i * 45); teks(": " + (b || "-"), 260, 150 + i * 45, "left", 700, 19, 400); });
    [["BASIC", wang(basic)], ["PER DAY", wang(basic / (s.hari || 26))], ["PER HOUR", wang(basic / (s.hari || 26) / 8)], ["DESIGNATION", s.jawatan2 || s.jawatan || "-"]].forEach(([a, b], i) => { teks(a, 930, 150 + i * 45, "right"); teks(": " + b, 960, 150 + i * 45, "left", 700, 19, 250); });
    const lajur = [20, 320, 420, 520, 670, 940, 1080, 1220];
    ["SALARY", "UNIT", "RATE", "AMOUNT", "DEDUCTIONS", "EMPLOYEE", "EMPLOYER"].forEach((h, i) => { kotak(lajur[i], 344, lajur[i + 1] - lajur[i], 44, true); teks(h, (lajur[i] + lajur[i + 1]) / 2, 373, "center", 700, 18); });
    const kiri = [["WORKING DAYS", s.hari || 26, ""], ["BASIC", "", wang(basic)], ...(s.elaun ? [["ALLOWANCE", "", wang(s.elaun)]] : []), ...(s.ot ? [["OVERTIME", "", wang(s.ot)]] : [])];
    const kanan = [["EPF", s.kwsp, s.kwspM], ["SOCSO", s.socso, s.socsoM], ["SOCSO EIS", s.eis, s.eisM], ["LATE HOUR", s.lewat], ["UNPAID LEAVE", s.cuti], ["OTHERS", s.lain]];
    for (let i = 0; i < 7; i++) {
      const y = 388 + i * 40; lajur.slice(0, -1).forEach((a, n) => kotak(a, y, lajur[n + 1] - a, 40));
      if (kiri[i]) { teks(kiri[i][0], 40, y + 27); teks(kiri[i][1], 370, y + 27, "center", 700); teks(kiri[i][2], 655, y + 27, "right", 700); }
      if (kanan[i]) { teks(kanan[i][0], 690, y + 27); if (kanan[i][1]) teks(wang(kanan[i][1]), 1065, y + 27, "right", 700); if (kanan[i][2]) teks(wang(kanan[i][2]), 1205, y + 27, "right", 700); }
    }
    kotak(20, 668, 500, 42); kotak(520, 668, 150, 42); kotak(670, 668, 270, 42); kotak(940, 668, 140, 42); kotak(1080, 668, 140, 42);
    teks("GROSS PAY", 505, 696, "right", 700); teks(wang(kasarS), 655, 696, "right", 700); teks("TOTAL DEDUCTIONS", 690, 696, "left", 700); teks(wang(tolak), 1065, 696, "right", 700); teks(wang(s.majikan), 1205, 696, "right", 700);
    kotak(20, 710, 325, 100); kotak(345, 710, 325, 100); kotak(670, 710, 270, 100, true); kotak(940, 710, 280, 100, true);
    teks("Authorised by :", 182, 735, "center"); teks(s.sah, 182, 795, "center"); teks("Received by :", 507, 735, "center"); teks("NET PAY", 805, 770, "center", 700, 28); teks(wang(bersih), 1205, 770, "right", 700, 30);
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
