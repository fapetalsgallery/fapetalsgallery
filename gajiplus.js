// Penapis Pre-order / Ready stock, edit payslip, dan kalkulator berkanun berasaskan jadual rasmi
(() => {
  // --- Katalog ---
  let jenis = "";
  function penapis() {
    const cari = $("#cariProduk");
    if (location.hash !== "#admin-produk" || !cari) return;
    document.querySelectorAll(".produkAdmin:not([data-jenis])").forEach(k => { const n = k.querySelector("[data-nampak]"); if (n) k.dataset.jenis = n.dataset.nampak; });
    if (!$("#jenisProduk")) {
      const chips = cari.previousElementSibling;
      chips.insertAdjacentHTML("beforebegin", `<div id="jenisProduk" class="pilihan">${[["", t("Semua item", "All items"), drafStok.data.length + draf.data.produk.length], ["produk", "Pre-order", draf.data.produk.length], ["stok", "Ready stock", drafStok.data.length]].map(([v, l, n]) => `<button type="button" class="${v === jenis ? "btn" : "ikon"}" data-jenis-pilih="${v}">${l} (${n})</button>`).join("")}</div>`);
    }
    $("#halaman").dataset.jenis = jenis;
  }
  document.head.insertAdjacentHTML("beforeend", `<style>#halaman[data-jenis="stok"] .produkAdmin[data-jenis="produk"],#halaman[data-jenis="produk"] .produkAdmin[data-jenis="stok"]{display:none}</style>`);

  // --- Kalkulator berkanun: amaun diambil daripada jadual yang ditampal admin ---
  const SKIM = { kwsp1: "EPF: Malaysian below 60", kwsp2: "EPF: Malaysian 60 and above", kwsp3: "EPF: foreign employee", socso1: "SOCSO: First Category", socso2: "SOCSO: Second Category", eis: "EIS", skbbk: "SKBBK" };
  const jadual = () => kew.tetapan?.jadual || {};
  const cariBaris = (k, upah) => jadual()[k]?.baris.find(([a, b]) => upah >= a && upah <= b);
  let hasil = null;
  function kalkulator() {
    const kanan = $("#kiraGaji");
    if (!kanan || $("#kiraStat")) return;
    const pilih = (id, keys, kosong) => `<select id="${id}">${kosong ? `<option value="">${kosong}</option>` : ""}${keys.map(k => `<option value="${k}">${SKIM[k]}</option>`).join("")}</select>`;
    kanan.insertAdjacentHTML("afterbegin", `<div class="kad" id="kiraStat"><h2>EPF · SOCSO · EIS · SKBBK · PCB</h2>
      <label>${t("Staf", "Staff")}<select id="sStaf">${(kew.staf || []).map(s => `<option value="${s.id}">${esc(s.nama)}</option>`).join("")}</select></label>
      <label>${t("Gaji untuk caruman (RM)", "Contribution wage (RM)")}<input id="sUpah" inputmode="decimal"></label>
      <label>EPF${pilih("sKwsp", ["kwsp1", "kwsp2", "kwsp3"], "-")}</label><label>SOCSO${pilih("sSocso", ["socso1", "socso2"], "-")}</label>
      <label><input type="checkbox" id="sEis" checked> EIS</label><label><input type="checkbox" id="sSkbbk" checked> SKBBK</label>
      <label>PCB (RM, ${t("daripada kalkulator LHDN", "from the LHDN calculator")})<input id="sPcb" inputmode="decimal"></label>
      <button type="button" class="btn putih penuh" data-stat="kira">${t("Kira", "Calculate")}</button><div id="sHasil"></div>
      <button type="button" class="btn penuh" data-stat="isi">${t("Isi dalam payslip", "Fill into payslip")}</button>
      <details class="kumpulan"><summary>${t("Jadual caruman rasmi", "Official contribution tables")}</summary>
        <label>${t("Skim", "Scheme")}${pilih("jSkim", Object.keys(SKIM))}</label><label>${t("Tarikh kuat kuasa", "Effective date")}<input type="date" id="jTarikh"></label>
        <label>${t("Tampal dari Excel, satu baris satu julat: gaji dari, gaji hingga, pekerja, majikan", "Paste from Excel, one band per line: wage from, wage to, employee, employer")}<textarea id="jBaris" rows="8"></textarea></label>
        <button type="button" class="btn penuh" data-stat="simpan">${t("Simpan jadual", "Save table")}</button></details></div>`);
    upahAsal(); muatJadual();
  }
  const upahAsal = () => { const s = (kew.staf || []).find(x => x.id === $("#sStaf")?.value); if (s) $("#sUpah").value = ((s.asas || 0) + (s.elaun || 0)).toFixed(2); hasil = null; if ($("#sHasil")) $("#sHasil").textContent = ""; };
  function muatJadual() { const j = jadual()[$("#jSkim").value]; $("#jTarikh").value = j?.dari || ""; $("#jBaris").value = j ? j.baris.map(r => r.join("\t")).join("\n") : ""; }
  function kira() {
    const upah = nombor($("#sUpah").value || "x"), baris = [], nilai = {};
    if (!(upah > 0)) return alert(t("Masukkan gaji.", "Enter the wage."));
    const skim = [["kwsp", "kwspM", $("#sKwsp").value], ["socso", "socsoM", $("#sSocso").value], ["eis", "eisM", $("#sEis").checked && "eis"], ["skbbk", "skbbkM", $("#sSkbbk").checked && "skbbk"]];
    for (const [p, m, k] of skim) {
      if (!k) { nilai[p] = nilai[m] = 0; continue; }
      const r = cariBaris(k, upah);
      if (r) { nilai[p] = r[2]; nilai[m] = r[3]; baris.push(`<p>${SKIM[k]} (${jadual()[k].dari}): ${t("pekerja", "employee")} ${rm(r[2])} · ${t("majikan", "employer")} ${rm(r[3])}</p>`); }
      else baris.push(`<p class="ralat">${SKIM[k]}: ${t("tiada jadual atau julat gaji. Isi manual.", "no table or wage band. Enter manually.")}</p>`);
    }
    const pcb = nombor($("#sPcb").value || "0"); if (pcb >= 0) nilai.pcb = pcb;
    hasil = nilai; $("#sHasil").innerHTML = baris.join("") + `<p>PCB: ${rm(nilai.pcb || 0)}</p>`;
  }
  function simpanJadual() {
    const dari = $("#jTarikh").value, teks = $("#jBaris").value.trim(), k = $("#jSkim").value;
    const baris = teks ? teks.split("\n").map(l => l.trim().split(/\t|;|\s+/).map(x => Number(x.replace(/RM|,/gi, "")))) : [];
    const salah = baris.findIndex(r => r.length !== 4 || r.some(n => !(n >= 0)) || r[0] > r[1]);
    if (salah >= 0) return alert(t("Baris tidak sah: ", "Invalid line: ") + (salah + 1));
    if (baris.some((r, i) => baris.some((x, n) => n !== i && r[0] <= x[1] && x[0] <= r[1]))) return alert(t("Julat gaji bertindih.", "Wage bands overlap."));
    if (baris.length && !dari) return alert(t("Isi tarikh kuat kuasa.", "Enter the effective date."));
    const semua = { ...jadual() }; if (baris.length) semua[k] = { dari, baris }; else delete semua[k];
    kew.tetapan = { ...kew.tetapan, jadual: semua, u: Date.now() }; simpanPeti(); alert(t("Jadual disimpan: ", "Table saved: ") + baris.length);
  }

  // --- Edit payslip ---
  let edit = null;
  function isiBorang(s) {
    const f = $("#slipBaru");
    if (!f) return;
    const nilai = { ...s, staf: s.stafId };
    if ((s.kwspM || 0) + (s.socsoM || 0) + (s.eisM || 0) + (s.skbbkM || 0)) nilai.majikan = "";
    for (const el of f.elements) if (el.name && el.name in nilai) el.value = nilai[el.name] === 0 ? "" : nilai[el.name];
    f.scrollIntoView();
  }
  document.addEventListener("submit", e => {
    if (e.target.id !== "slipBaru" || !edit) return;
    const lama = edit, sebelum = new Set((kew.slip || []).map(s => s.id));
    setTimeout(() => setTimeout(() => {
      // Gaji asas kekal seperti payslip asal
      const s = kew.slip.find(x => !sebelum.has(x.id) && x.stafId === lama.stafId && x.bulan === lama.bulan);
      if (s) { s.asas = lama.asas; s.u = Date.now(); edit = null; simpanPeti(); papar(); }
    }, 0), 0);
  }, true);
  function butangEdit() {
    document.querySelectorAll('[data-papar]').forEach(b => { if (!b.parentElement.querySelector("[data-editslip]")) b.insertAdjacentHTML("beforebegin", `<button type="button" class="ikon" data-editslip="${b.dataset.papar}">✏️ Edit</button> `); });
  }

  document.addEventListener("click", e => {
    if (!dibuka()) return;
    const j = e.target.closest("[data-jenis-pilih]"), s = e.target.closest("[data-stat]"), ed = e.target.closest("[data-editslip]");
    if (j) {
      jenis = j.dataset.jenisPilih;
      document.querySelectorAll("[data-jenis-pilih]").forEach(b => { b.className = b === j ? "btn" : "ikon"; });
      $('[data-kod-pilih="*"]')?.click(); // tunjuk semua kod dalam jenis yang dipilih
      setTimeout(penapis, 0);
    }
    if (s?.dataset.stat === "kira") kira();
    if (s?.dataset.stat === "simpan") simpanJadual();
    if (s?.dataset.stat === "isi") {
      const f = $("#slipBaru");
      if (!hasil) kira();
      if (!f || !hasil) return;
      f.elements.staf.value = $("#sStaf").value; f.elements.staf.dispatchEvent(new Event("change"));
      for (const [k, v] of Object.entries(hasil)) if (f.elements.namedItem(k)) f.elements.namedItem(k).value = v || "";
      f.scrollIntoView();
    }
    if (ed) { edit = kew.slip.find(x => x.id === ed.dataset.editslip); isiBorang(edit); }
  });
  document.addEventListener("change", e => { if (e.target.id === "sStaf") upahAsal(); if (e.target.id === "jSkim") muatJadual(); });
  addEventListener("hashchange", () => { edit = null; hasil = null; });
  let menunggu;
  new MutationObserver(() => { clearTimeout(menunggu); menunggu = setTimeout(() => { if (!dibuka()) return; penapis(); if (location.hash === "#admin-gaji") { kalkulator(); butangEdit(); } }, 80); }).observe($("#halaman"), { childList: true, subtree: true });
})();
