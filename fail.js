// Pengurus Dokumen. Awam: #/dokumen. Admin: #admin-fail. Keselamatan dikawal oleh RLS Supabase.
(() => {
  const JENIS = { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
  let senarai = [], cari = "", kat = "", sunting = null;
  const laluanFail = p => p.split("/").map(encodeURIComponent).join("/");
  const tokenAdmin = () => akaunSync.refresh ? token() : Promise.reject(new Error(t("Sambungkan akaun di menu Sync dahulu.", "Connect your account in the Sync menu first.")));
  const rekod = async (q, pilihan, tk) => {
    const h = await api("/rest/v1/documents" + q, { ...pilihan, headers: { Prefer: "return=representation" } }, tk);
    if (!h.length) throw new Error(t("Tiada kebenaran admin atau rekod tidak wujud.", "No admin permission, or the record is gone."));
    return h[0];
  };
  const buangFail = (p, tk) => api("/storage/v1/object/documents/" + laluanFail(p), { method: "DELETE" }, tk);
  const adminKini = () => location.hash === "#admin-fail";

  async function muat() {
    const el = $("#failSenarai"); if (!el) return;
    el.innerHTML = `<p>${t("Memuatkan...", "Loading...")}</p>`;
    try {
      if (!syncCfg) throw new Error(t("Supabase belum disambungkan.", "Supabase is not connected."));
      const tk = adminKini() ? await tokenAdmin() : undefined;
      senarai = await api(`/rest/v1/documents?select=*&order=updated_at.desc${tk ? "" : "&status=eq.published"}`, { cache: "no-store" }, tk);
      lukis();
    } catch (e) { el.innerHTML = `<p class="ralat">${esc(e.message)}</p>`; }
  }
  function lukis() {
    const el = $("#failSenarai"), pilih = $("#failKat"), adm = adminKini(); if (!el) return;
    const semua = [...new Set(senarai.map(d => d.category))].sort();
    pilih.innerHTML = `<option value="">${t("Semua kategori", "All categories")}</option>` + semua.map(k => `<option ${k === kat ? "selected" : ""}>${esc(k)}</option>`).join("");
    const ada = senarai.filter(d => (!kat || d.category === kat) && (d.title + " " + d.description).toLowerCase().includes(cari));
    el.innerHTML = ada.map(d => `<div class="kad"><h3>${esc(d.title)}</h3><p>${esc(d.description)}</p>
      <p><small>${esc(d.category)} · ${esc(d.file_name)} · ${Math.ceil(d.file_size / 1024)} KB · ${t("Dikemas kini", "Updated")} ${new Date(d.updated_at).toLocaleDateString("en-GB")}${adm ? ` · <b>${d.status === "published" ? "Published" : "Draft"}</b>` : ""}</small></p>
      <button type="button" class="btn penuh" data-f="turun" data-id="${d.id}">${t("Muat turun", "Download")}</button>
      ${adm ? `<button type="button" class="ikon" data-f="edit" data-id="${d.id}">✏️ Edit</button> <button type="button" class="ikon" data-f="padam" data-id="${d.id}">🗑️ ${t("Padam", "Delete")}</button>` : ""}</div>`).join("") || `<p>${t("Tiada dokumen.", "No documents.")}</p>`;
  }
  function borang() {
    const d = sunting || {}, v = k => esc(d[k] || "");
    $("#failBorang").innerHTML = `<form id="borangFail" class="kad"><h2>${sunting ? t("Edit dokumen", "Edit document") : t("Dokumen baharu", "New document")}</h2>
      <label>${t("Tajuk", "Title")}<input name="title" required maxlength="150" value="${v("title")}"></label>
      <label>${t("Penerangan", "Description")}<textarea name="description" maxlength="1000">${v("description")}</textarea></label>
      <label>${t("Kategori", "Category")}<input name="category" required maxlength="60" value="${v("category")}"></label>
      <label>Status<select name="status"><option value="draft">Draft</option><option value="published" ${d.status === "published" ? "selected" : ""}>Published</option></select></label>
      <label>${sunting ? t("Ganti fail (pilihan)", "Replace file (optional)") : t("Fail", "File")} (PDF, Word, Excel, JPG, PNG; max 10 MB)<input type="file" name="fail" accept="${Object.keys(JENIS).map(x => "." + x).join()}" ${sunting ? "" : "required"}></label>
      <progress hidden></progress><p class="ralat" role="alert"></p>
      <button class="btn penuh">${t("Simpan", "Save")}</button>${sunting ? `<button type="button" class="btn putih penuh" data-f="batal">${t("Batal", "Cancel")}</button>` : ""}</form>`;
  }
  async function simpanDok(f) {
    const r = f.querySelector(".ralat"), tombol = f.querySelector(".btn"), bar = f.querySelector("progress");
    const fail = f.elements.fail.files[0], lama = sunting;
    const isi = Object.fromEntries(["title", "description", "category", "status"].map(k => [k, f.elements[k].value.trim()]));
    const ext = fail?.name.split(".").pop().toLowerCase();
    if (fail && (!JENIS[ext] || fail.size > 10485760)) return r.textContent = t("Jenis fail tidak disokong atau melebihi 10 MB.", "Unsupported file type or over 10 MB.");
    tombol.disabled = true; bar.hidden = false; r.textContent = "";
    let baru = "";
    try {
      const tk = await tokenAdmin();
      if (fail) {
        baru = `${crypto.randomUUID()}.${ext}`;
        await api("/storage/v1/object/documents/" + baru, { method: "POST", body: fail, headers: { "Content-Type": JENIS[ext] } }, tk);
        Object.assign(isi, { file_name: fail.name, file_path: baru, file_type: JENIS[ext], file_size: fail.size });
      }
      await rekod(lama ? "?id=eq." + lama.id : "", { method: lama ? "PATCH" : "POST", body: JSON.stringify(isi) }, tk);
      // Fail lama dibuang hanya selepas rekod baharu selamat.
      if (lama && baru) await buangFail(lama.file_path, tk).catch(() => {});
      sunting = null; borang(); muat(); alert(t("Berjaya disimpan.", "Saved."));
    } catch (e) {
      // Fail baharu sengaja tidak dibuang: rekod mungkin sudah tersimpan walaupun sambungan terputus.
      r.textContent = `${t("Gagal simpan", "Save failed")}: ${e.message}`;
      tombol.disabled = false; bar.hidden = true;
    }
  }
  async function tindakan(f, id) {
    if (f === "batal") { sunting = null; return borang(); }
    const d = senarai.find(x => x.id === id); if (!d) return;
    try {
      if (f === "edit") { sunting = d; borang(); return $("#failBorang").scrollIntoView(); }
      const tk = adminKini() ? await tokenAdmin() : undefined;
      if (f === "turun") {
        const j = await api("/storage/v1/object/sign/documents/" + laluanFail(d.file_path), { method: "POST", body: JSON.stringify({ expiresIn: 60 }) }, tk);
        return location.assign(`${syncCfg.url}/storage/v1${j.signedURL}&download=${encodeURIComponent(d.file_name)}`);
      }
      if (f === "padam" && confirm(`${t("Padam dokumen ini selama-lamanya?", "Permanently delete this document?")}\n${d.title}`)) {
        await rekod("?id=eq." + d.id, { method: "DELETE" }, tk);
        await buangFail(d.file_path, tk).catch(() => {});
        if (sunting?.id === id) { sunting = null; borang(); }
        muat(); alert(t("Dokumen dipadam.", "Document deleted."));
      }
    } catch (e) { alert(e.message); }
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) tindakan(b.dataset.f, b.dataset.id); });
  document.addEventListener("input", e => { if (e.target.id === "failCari") { cari = e.target.value.toLowerCase(); lukis(); } });
  document.addEventListener("change", e => { if (e.target.id === "failKat") { kat = e.target.value; lukis(); } });
  document.addEventListener("submit", e => { if (e.target.id === "borangFail") { e.preventDefault(); simpanDok(e.target); } });

  // Sambung pada papar() sedia ada tanpa mengubah script.js.
  const paparAsal = papar;
  papar = function () {
    paparAsal();
    const h = location.hash, awam = h === "#/dokumen", adm = adminKini() && dibuka();
    $("#menu").insertAdjacentHTML("beforeend", `<a href="#/dokumen" class="${awam ? "aktif" : ""}">${t("Dokumen", "Documents")}</a>`);
    if (h.startsWith("#admin") && dibuka()) $("#halaman .pilihan")?.insertAdjacentHTML("beforeend", `<a class="ikon" href="#admin-fail">${t("Dokumen", "Documents")}</a>`);
    if (!awam && !adm) return;
    sunting = null; cari = kat = ""; senarai = [];
    const badan = `<div class="sempit"><h1>${t("Dokumen", "Documents")}</h1>${adm ? `<div id="failBorang"></div>` : ""}
      <label>${t("Cari", "Search")}<input type="search" id="failCari"></label><label>${t("Kategori", "Category")}<select id="failKat"></select></label><div id="failSenarai"></div></div>`;
    $("#halaman").innerHTML = (adm ? barAdmin() : "") + badan;
    if (adm) { $("#halaman .pilihan")?.insertAdjacentHTML("beforeend", `<a class="ikon" href="#admin-fail">${t("Dokumen", "Documents")}</a>`); borang(); }
    muat();
  };
})();
