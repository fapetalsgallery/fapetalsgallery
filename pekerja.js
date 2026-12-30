// Pengurusan pekerja: tambah, edit, padam, cari, tapis, profil, import/export Excel
(() => {
  // [kunci, label (juga tajuk lajur Excel), jenis atau pilihan]
  const MEDAN = [["idPekerja", "Employee ID"], ["nama", "Full Name"], ["ic", "IC / Passport Number"], ["warga", "Nationality"], ["lahir", "Date of Birth", "date"], ["jantina", "Gender", ["Female", "Male"]],
    ["jabatan", "Department"], ["jawatan", "Designation"], ["jenisKerja", "Employment Type", ["Full-time", "Part-time", "Contract", "Intern"]], ["mula", "Date Joined", "date"], ["bank", "Bank Name"], ["akaun", "Bank Account Number"],
    ["asas", "Basic Salary", "nombor"], ["elaun", "Allowance", "nombor"], ["status", "Employment Status", ["Active", "Probation", "Resigned", "Terminated"]]];
  let sunting = null, cari = "", tapisS = "", tapisJ = "";
  const staf = () => kew.staf || [];
  const paparNilai = (s, [k, , j]) => j === "nombor" ? rm(s[k] || 0) : s[k] || "-";
  function medan([k, label, j]) {
    const v = sunting?.[k] ?? "";
    if (Array.isArray(j)) return `<label>${label}<select name="${k}">${["", ...j].map(o => `<option ${o === v ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
    return `<label>${label}<input name="${k}" type="${j === "date" ? "date" : "text"}" ${j === "nombor" ? 'inputmode="decimal"' : ""} value="${esc(v)}" ${k === "nama" || k === "asas" ? "required" : ""}></label>`;
  }
  function halaman() {
    const jabatan = [...new Set(staf().map(s => s.jabatan).filter(Boolean))].sort();
    const pilih = (id, semua, list, v) => `<select id="${id}"><option value="">${semua}</option>${list.map(o => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    return `<div class="sempit"><h1>Employees (${staf().length})</h1>
      <div class="pilihan"><button type="button" class="btn" data-pk="baru">+ Add Employee</button><button type="button" class="ikon" data-pk="export">⬇️ Export Excel</button><label class="ikon">⬆️ Import Excel<input type="file" id="pkFail" accept=".xlsx,.xls,.csv" hidden></label></div>
      ${sunting ? `<form id="pkBorang" class="kad" novalidate><h2>${sunting.id ? "Edit Employee" : "Add Employee"}</h2>${MEDAN.map(medan).join("")}<button class="btn penuh">Save</button><button type="button" class="btn putih penuh" data-pk="batal">Cancel</button></form>` : ""}
      <input type="search" id="pkCari" placeholder="Search name, ID, IC, designation" value="${esc(cari)}">
      <div class="dua">${pilih("pkStatus", "All statuses", MEDAN[14][2], tapisS)}${pilih("pkJabatan", "All departments", jabatan, tapisJ)}</div>
      ${[...staf()].sort((a, b) => String(a.idPekerja || a.nama).localeCompare(b.idPekerja || b.nama, undefined, { numeric: true })).map(s => `<details class="kad pkKad" data-cari="${esc(`${s.nama} ${s.idPekerja || ""} ${s.ic || ""} ${s.jawatan || ""}`.toLowerCase())}" data-s="${esc(s.status || "")}" data-j="${esc(s.jabatan || "")}">
        <summary><b>${esc(s.idPekerja || "-")} · ${esc(s.nama)}</b><br><small>${esc(s.jawatan || "-")} · ${esc(s.status || "-")}</small></summary>
        ${MEDAN.map(m => `<p class="jumlah"><span>${m[1]}</span><span>${esc(paparNilai(s, m))}</span></p>`).join("")}
        <button type="button" class="ikon" data-pk="edit" data-id="${s.id}">✏️ Edit</button> <button type="button" class="ikon" data-pk="padam" data-id="${s.id}">🗑️ Delete</button></details>`).join("") || "<p>No employees yet.</p>"}</div>`;
  }
  const tapis = () => document.querySelectorAll(".pkKad").forEach(k => { k.hidden = !(k.dataset.cari.includes(cari) && (!tapisS || k.dataset.s === tapisS) && (!tapisJ || k.dataset.j === tapisJ)); });
  const nom = v => { const x = String(v ?? "").replace(/RM|,|\s/gi, ""); return x === "" ? 0 : Number(x); };
  const nomborId = l => "FAPGEID" + String(1 + Math.max(0, ...l.map(s => +(/^FAPGEID(\d+)$/.exec(s.idPekerja) || [0, 0])[1]))).padStart(3, "0");
  const idBerikut = () => nomborId(staf());
  // ID lama (EMP001) atau kosong ditukar kepada format FAPGEID
  function tukarId() {
    const l = staf().filter(s => !s.idPekerja || /^EMP\d+$/.test(s.idPekerja));
    l.forEach(s => { s.idPekerja = nomborId(staf()); s.u = Date.now(); });
    if (l.length) simpanPeti();
  }

  const muatExcel = () => window.XLSX ? Promise.resolve() : new Promise((ok, gagal) => {
    const s = Object.assign(document.createElement("script"), { src: "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", onload: ok, onerror: () => { s.remove(); gagal(new Error("Excel library could not load. Check the internet connection.")); } });
    document.head.append(s);
  });
  async function eksport() {
    await muatExcel();
    const baris = staf().map(s => Object.fromEntries(MEDAN.map(([k, l, j]) => [l, j === "nombor" ? s[k] || 0 : String(s[k] || "")])));
    // Fail kosong masih ada tajuk lajur, sebagai templat import
    const ws = XLSX.utils.json_to_sheet(baris, { header: MEDAN.map(m => m[1]) }), wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Employees"); XLSX.writeFile(wb, "FA-Petals-employees.xlsx");
  }
  async function import_(fail) {
    await muatExcel();
    const wb = XLSX.read(await fail.arrayBuffer(), { cellDates: true }), baris = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { raw: false, dateNF: "yyyy-mm-dd", defval: "" });
    let baru = 0, kemas = 0, langkau = 0;
    const senarai = staf().map(s => ({ ...s }));
    for (const r of baris) {
      const d = {};
      for (const [k, l, j] of MEDAN) { const v = String(r[l] ?? "").trim(); if (v !== "") d[k] = j === "nombor" ? nom(v) : v; }
      if (!d.nama || [d.asas, d.elaun].some(n => n !== undefined && !(n >= 0)) || [d.lahir, d.mula].some(x => x && !/^\d{4}-\d{2}-\d{2}$/.test(x))) { langkau++; continue; }
      const ada = d.idPekerja && senarai.find(s => s.idPekerja === d.idPekerja);
      if (ada) { Object.assign(ada, d, { u: Date.now() }); kemas++; }
      else { senarai.push({ asas: 0, elaun: 0, jawatan: "", ...d, id: idBaru(), idPekerja: d.idPekerja || nomborId(senarai), u: Date.now() }); baru++; }
    }
    if (!confirm(`Import: ${baru} new, ${kemas} updated, ${langkau} skipped (missing name or invalid number/date). Continue?`)) return;
    kew.staf = senarai; simpanPeti(); papar();
  }

  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (!dibuka()) return;
    if (/^#admin-(pekerja|gaji)$/.test(location.hash)) tukarId();
    if (location.hash === "#admin-pekerja") { $("#halaman").innerHTML = barAdmin() + halaman(); tapis(); }
    if (location.hash === "#admin-gaji") {
      // Elaun tetap diisi secara automatik ikut pekerja dipilih
      const f = $("#slipBaru"), isi = () => { const s = staf().find(x => x.id === f.elements.staf.value); f.elements.elaun.value = s?.elaun || ""; };
      if (f) { isi(); f.elements.staf.addEventListener("change", isi); }
    }
  };
  document.head.insertAdjacentHTML("beforeend", `<style>#stafBaru,p.jumlah:has([data-u="padamstaf"]){display:none!important}</style>`);
  document.addEventListener("input", e => { if (e.target.id === "pkCari") { cari = e.target.value.toLowerCase(); tapis(); } });
  document.addEventListener("change", e => {
    if (e.target.id === "pkStatus") { tapisS = e.target.value; tapis(); }
    if (e.target.id === "pkJabatan") { tapisJ = e.target.value; tapis(); }
    if (e.target.id === "pkFail" && dibuka() && e.target.files[0]) import_(e.target.files[0]).catch(x => alert(x.message));
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-pk]");
    if (!b || !dibuka()) return;
    const { pk, id } = b.dataset, s = staf().find(x => x.id === id);
    if (pk === "export") return eksport().catch(x => alert(x.message));
    if (pk === "padam") { if (!confirm(`Delete employee ${s.nama}? Saved payslips are kept.`)) return; buang("staf", id); return papar(); }
    sunting = pk === "baru" ? { idPekerja: idBerikut(), status: "Active" } : pk === "edit" ? { ...s } : null;
    papar(); if (sunting) $("#pkBorang").scrollIntoView();
  });
  document.addEventListener("submit", e => {
    const f = e.target;
    if (f.id !== "pkBorang") return;
    e.preventDefault();
    const d = Object.fromEntries(MEDAN.map(([k, , j]) => [k, j === "nombor" ? nom(f.elements.namedItem(k).value) : f.elements.namedItem(k).value.trim()]));
    if (!d.nama || !f.elements.asas.value.trim() || !(d.asas >= 0) || !(d.elaun >= 0)) return alert("Enter the full name and a valid basic salary.");
    if (d.idPekerja && staf().some(s => s.idPekerja === d.idPekerja && s.id !== sunting.id)) return alert("This Employee ID is already used.");
    const rekod = { ...sunting, ...d, jawatan2: d.jawatan, id: sunting.id || idBaru(), u: Date.now() };
    kew.staf = sunting.id ? staf().map(s => s.id === rekod.id ? rekod : s) : [...staf(), rekod];
    sunting = null; simpanPeti(); papar();
  });
})();
