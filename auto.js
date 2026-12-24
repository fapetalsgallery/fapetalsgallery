// Simpan automatik ke website (Supabase). Tiada lagi muat turun fail .js atau upload ke GitHub.
(() => {
  document.head.insertAdjacentHTML("beforeend", `<style>[data-muat],[data-l="muatstok"],[data-l="muatkandungan"]{display:none!important}
  .pilihan [data-kunci-akaun]{order:99}
  #butangSimpan{position:fixed;right:12px;bottom:12px;z-index:98}
  #statusAuto{position:fixed;left:12px;right:12px;bottom:72px;z-index:99;padding:10px;border-radius:12px;background:#2b2226;color:#fff;text-align:center}</style>`);
  const kotak = document.body.appendChild(Object.assign(document.createElement("div"), { id: "statusAuto", hidden: true }));
  kotak.setAttribute("role", "status");
  let masaSorok;
  const papanStatus = (teks, kekal) => {
    clearTimeout(masaSorok); kotak.textContent = teks; kotak.hidden = false;
    if (!kekal) masaSorok = setTimeout(() => { kotak.hidden = true; }, 3000);
  };
  // Apa yang sedang live di website
  const sudah = Object.fromEntries(Object.entries({ data: TETAPAN, stok: stokAsal, kandungan: kandunganAsal, jadual: jadualAsal, jejak: statusTracking }).map(([k, v]) => [k, JSON.stringify(v)]));
  let sebelum = "", sibuk = false, tunggu = 0, belum = false;

  async function semak(paksa) {
    if (sibuk || !dibuka()) return;
    const ubah = Object.entries(bahagianLaman()).map(([k, v]) => [k, JSON.stringify(v)]).filter(([k, v]) => v !== sudah[k]);
    belum = ubah.length > 0;
    const kini = JSON.stringify(ubah);
    if (!paksa && kini !== sebelum) { sebelum = kini; tunggu = 0; return; } // tunggu admin berhenti menaip
    if (!belum || Date.now() < tunggu) return;
    sibuk = true;
    try {
      if (!syncCfg || !akaunSync.refresh) throw new Error(t("Sambungkan akaun di menu Sync.", "Connect your account in the Sync menu."));
      papanStatus(t("Menyimpan...", "Saving..."), true);
      const tk = await token();
      const awan = await api("/rest/v1/laman?select=kunci,dikemas", { cache: "no-store" }, tk);
      if (awan.some(a => ubah.some(([k]) => k === a.kunci) && lamanDimuat[a.kunci] !== a.dikemas))
        throw new Error(t("Peranti lain sudah mengubah data ini. Muat semula halaman, kemudian buat perubahan sekali lagi.", "Another device changed this data. Reload the page, then make your change again."));
      const masa = new Date().toISOString();
      const hasil = await api("/rest/v1/laman?on_conflict=kunci", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(ubah.map(([kunci, v]) => ({ kunci, isi: JSON.parse(v), dikemas: masa }))) }, tk);
      hasil.forEach(h => { lamanDimuat[h.kunci] = h.dikemas; });
      gunaLaman(Object.fromEntries(ubah.map(([k, v]) => [k, JSON.parse(v)])));
      ubah.forEach(([k, v]) => { sudah[k] = v; });
      belum = false;
      papanStatus(`✓ ${t("Disimpan. Sudah live.", "Saved. Now live.")}`);
    } catch (e) {
      tunggu = Date.now() + 30000; // cuba semula selepas 30 saat
      papanStatus(`⚠️ ${t("Belum disimpan", "Not saved")}: ${e.message}`, true);
    } finally { sibuk = false; }
  }
  setInterval(semak, 1500);
  // Butang Save pada semua halaman admin
  const butang = document.body.appendChild(Object.assign(document.createElement("button"), { type: "button", id: "butangSimpan", className: "btn", textContent: "💾 Save" }));
  const tunjuk = () => { butang.hidden = !(location.hash.startsWith("#admin") && dibuka()); };
  setInterval(tunjuk, 500); tunjuk();
  butang.addEventListener("click", async () => {
    document.activeElement?.blur(); tunggu = 0;
    await semak(true); await sync();
    if (!belum) papanStatus(syncCfg && akaunSync.refresh ? `✓ ${t("Disimpan", "Saved")}. ${statusSync}` : t("Disimpan pada peranti ini. Sambungkan Sync.", "Saved on this device. Connect Sync."));
  });
  addEventListener("beforeunload", e => { if (belum) e.preventDefault(); });
})();
