// Gambar disimpan dalam Supabase Storage (bukan dalam storan telefon), dengan senarai untuk padam
(() => {
  const BUCKET = "gambar";
  const bersambung = () => !!(syncCfg && akaunSync.refresh && dibuka());
  window.unggahGambar = async data => {
    const blob = await (await fetch(data)).blob(), ext = blob.type === "image/png" ? "png" : "jpg", nama = `${crypto.randomUUID()}.${ext}`;
    await api(`/storage/v1/object/${BUCKET}/${nama}`, { method: "POST", body: blob, headers: { "Content-Type": blob.type } }, await token());
    return `${syncCfg.url}/storage/v1/object/public/${BUCKET}/${nama}`;
  };
  let diberitahu = false;
  // Setiap gambar baharu terus dimuat naik; pautan pendek sahaja disimpan
  const kecilAsal = kecilkan;
  kecilkan = async function (fail, maks) {
    const data = await kecilAsal(fail, maks);
    try { if (bersambung()) return await window.unggahGambar(data); throw new Error(t("Sambungkan akaun di menu Sync & backup.", "Connect your account in Sync & backup.")); }
    catch (e) {
      if (!diberitahu) { diberitahu = true; alert(`${t("Gambar disimpan sementara pada telefon ini sahaja.", "The photo is kept on this phone only for now.")} ${e.message}`); }
      return data;
    }
  };

  const akarDraf = () => [[draf, "fa_draf"], [drafStok, "fa_drafstok"], [drafKand, "fa_drafkandungan"]];
  // Cari semua gambar dalam draf: [objek, kunci, nilai, label]
  function semuaGambar() {
    const l = [];
    const jalan = (o, label) => {
      if (!o || typeof o !== "object") return;
      for (const [k, v] of Object.entries(o)) {
        const nama = o.kod || o.nama || label;
        if (typeof v === "string" && (v.startsWith("data:image") || v.includes(`/object/public/${BUCKET}/`))) l.push([o, k, v, nama]);
        else jalan(v, nama);
      }
    };
    akarDraf().forEach(([d, kunci]) => jalan(d.data, kunci === "fa_drafkandungan" ? t("Ulasan / kandungan", "Review / content") : "Media / Home"));
    return l;
  }
  // Simpan senyap: ralat storan penuh tidak diulang-ulang semasa memindahkan
  const simpanSemuaDraf = () => akarDraf().every(([d, kunci]) => { try { localStorage.setItem(kunci, JSON.stringify(d)); return true; } catch { return false; } });
  let sedang = false;
  async function pindah(status = () => {}) {
    if (sedang) return;
    if (!bersambung()) return status(t("Sambungkan akaun di menu Sync & backup dahulu.", "Connect your account in Sync & backup first."));
    const lama = semuaGambar().filter(x => x[2].startsWith("data:image"));
    sedang = true;
    let n = 0;
    try {
      const sudah = new Map();
      for (const [o, k, v] of lama) {
        if (!sudah.has(v)) sudah.set(v, await window.unggahGambar(v));
        o[k] = sudah.get(v); n++;
        simpanSemuaDraf();
        status(`${t("Memindahkan", "Moving")} ${n}/${lama.length}...`);
      }
      status(simpanSemuaDraf() ? `✓ ${n} ${t("gambar dipindahkan. Storan telefon sudah lapang.", "photo(s) moved. Phone storage is free again.")}` : t("Storan masih penuh.", "Storage is still full."));
      if (n) $("#butangSimpan")?.click();
    } catch (e) {
      status(`⚠️ ${t("Gagal memindahkan. Sudah jalankan supabase-gambar.sql?", "Move failed. Have you run supabase-gambar.sql?")} ${e.message}`);
    } finally { sedang = false; }
  }
  function padam(url) {
    semuaGambar().filter(x => x[2] === url).forEach(([o, k]) => { if (Array.isArray(o)) o.splice(o.indexOf(url), 1); else if (o.url === url && draf.data.media?.includes(o)) draf.data.media.splice(draf.data.media.indexOf(o), 1); else o[k] = ""; });
    if (!simpanSemuaDraf()) alert(t("Storan masih penuh. Padam satu gambar lagi.", "Storage is still full. Delete one more photo."));
    $("#butangSimpan")?.click();
    const nama = url.split(`/object/public/${BUCKET}/`)[1];
    // Fail dibuang selepas website sempat dikemas kini
    if (nama && bersambung()) setTimeout(async () => { try { await api(`/storage/v1/object/${BUCKET}/${nama}`, { method: "DELETE" }, await token()); } catch {} }, 20000);
  }
  function panel() {
    const h1 = $("#halaman h1");
    if (!h1) return;
    $("#panelGambar")?.remove();
    const l = semuaGambar(), unik = [...new Map(l.map(x => [x[2], x])).values()];
    const guna = Object.keys(localStorage).reduce((a, k) => a + (localStorage.getItem(k) || "").length, 0) / 1048576;
    h1.parentElement.insertAdjacentHTML("beforeend", `<div class="kad" id="panelGambar"><h2>${t("Gambar yang diupload", "Uploaded photos")} (${unik.length})</h2>
      <p>${t("Storan telefon digunakan", "Phone storage used")}: ${guna.toFixed(1)} MB / ±5 MB</p>
      <button type="button" class="btn penuh" data-gpindah>☁️ ${t("Pindahkan gambar ke Supabase", "Move photos to Supabase")} (${unik.filter(x => x[2].startsWith("data:")).length})</button><p role="status" id="statusGambar"></p>
      <div class="grid">${unik.map(([, , v, nama], i) => `<div><img src="${esc(v)}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px" loading="lazy"><small>${esc(nama)}</small><button type="button" class="ikon" data-gpadam="${i}">🗑️ ${t("Padam", "Delete")}</button></div>`).join("")}</div></div>`);
    panel.senarai = unik.map(x => x[2]);
  }
  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (location.hash === "#admin-sync" && dibuka()) panel();
    // Pindahkan secara automatik apabila admin sudah bersambung
    if (location.hash.startsWith("#admin") && bersambung() && !sessionStorage.getItem("fa_pindah")) { sessionStorage.setItem("fa_pindah", "1"); pindah(); }
  };
  document.addEventListener("click", e => {
    if (!dibuka()) return;
    const p = e.target.closest("[data-gpadam]");
    if (e.target.closest("[data-gpindah]")) pindah(s => { const el = $("#statusGambar"); if (el) el.textContent = s; }).then(() => { const s = $("#statusGambar")?.textContent; panel(); if (s) $("#statusGambar").textContent = s; });
    if (p && confirm(t("Padam gambar ini daripada website?", "Delete this photo from the website?"))) { padam(panel.senarai[p.dataset.gpadam]); panel(); }
  });
})();
