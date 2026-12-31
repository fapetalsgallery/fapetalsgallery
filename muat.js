// Muatkan versi live (yang diterbitkan dari Admin), kemudian jalankan website.
const lamanDimuat = {};
function gunaLaman(isi) {
  const ganti = (senarai, baru) => senarai.splice(0, senarai.length, ...baru);
  if (isi.data) Object.assign(TETAPAN, isi.data);
  if (isi.stok) ganti(STOK, isi.stok);
  if (isi.kandungan) Object.assign(KANDUNGAN, isi.kandungan);
  if (isi.jadual) Object.assign(JADUAL, isi.jadual);
  if (isi.jejak) ganti(TRACKING, isi.jejak);
}
(async () => {
  const cfg = typeof SYNC === "undefined" ? null : SYNC;
  if (cfg) {
    try {
      const henti = new AbortController();
      setTimeout(() => henti.abort(), 6000);
      const r = await fetch(cfg.url + "/rest/v1/laman?select=kunci,isi,dikemas", { headers: { apikey: cfg.key }, signal: henti.signal, cache: "no-store" });
      if (r.ok) {
        const baris = await r.json();
        baris.forEach(b => { lamanDimuat[b.kunci] = b.dikemas; });
        gunaLaman(Object.fromEntries(baris.map(b => [b.kunci, b.isi])));
      }
    } catch {} // tiada sambungan: guna fail asal
  }
  for (const nama of ["script", "kalendar", "kewangan", "laman", "akaun", "pesanan", "sync", "dokumen", "urus", "kos", "terbit", "cms", "tambahan", "pass", "docs", "pekerja", "menu", "susun", "gaji", "gajiplus", "v10", "kurier", "katalog", "gambar", "auto"]) {
    await new Promise((ok, gagal) => { const s = document.createElement("script"); s.src = nama + ".js"; s.onload = ok; s.onerror = gagal; document.body.append(s); });
  }
  papar();
})();
