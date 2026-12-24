// Sync antara peranti melalui Supabase. Hanya data yang SUDAH dienkripsi dihantar.
const syncCfg = typeof SYNC === "undefined" ? null : SYNC;
let statusSync = "", akses = null, sedangSync = null, mahuLagi = false, masaSync;

const setStatus = s => { statusSync = s; const el = $("#statusSync"); if (el) el.textContent = s; };

/* Gabung data dua peranti: rekod paling baharu menang, rekod dipadam kekal dipadam. */
function gabung(a, b) {
  const padam = { ...a.padam };
  for (const [id, w] of Object.entries(b.padam || {})) padam[id] = Math.max(w, padam[id] || 0);
  const senarai = k => {
    const peta = new Map();
    [...(a[k] || []), ...(b[k] || [])].forEach(x => { const l = peta.get(x.id); if (!l || (x.u || 0) > (l.u || 0)) peta.set(x.id, x); });
    return [...peta.values()].filter(x => !(x.id in padam)).sort((x, y) => x.id.localeCompare(y.id));
  };
  const kos = {}, kosU = {};
  for (const kod of [...new Set([...Object.keys(a.kos), ...Object.keys(b.kos), ...Object.keys(a.kosU || {}), ...Object.keys(b.kosU || {})])].sort()) {
    const ua = a.kosU?.[kod] || 0, ub = b.kosU?.[kod] || 0;
    const pilih = ub > ua || (ub === ua && a.kos[kod] === undefined) ? b : a;
    if (pilih.kos[kod] !== undefined) kos[kod] = pilih.kos[kod];
    if (Math.max(ua, ub)) kosU[kod] = Math.max(ua, ub);
  }
  const tetapan = (b.tetapan?.u || 0) > (a.tetapan?.u || 0) ? b.tetapan : a.tetapan;
  return { kos, kosU, padam, tetapan, jualan: senarai("jualan"), belian: senarai("belian"), stok: senarai("stok"), staf: senarai("staf"), slip: senarai("slip"), bahan: senarai("bahan"), kiraan: senarai("kiraan") };
}
const bentuk = d => JSON.stringify(gabung(d, d));

async function api(laluan, pilihan = {}, token) {
  const r = await fetch(syncCfg.url + laluan, { ...pilihan, headers: { apikey: syncCfg.key, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...pilihan.headers } });
  const isi = await r.json().catch(() => null);
  if (!r.ok) { const e = new Error(isi?.msg || isi?.error_description || isi?.message || r.status); e.status = r.status; throw e; }
  return isi;
}
function terimaToken(j) {
  akses = { token: j.access_token, tamat: Date.now() + (j.expires_in - 60) * 1000 };
  akaunSync = { ...akaunSync, refresh: j.refresh_token };
}
async function token() {
  if (akses && Date.now() < akses.tamat) return akses.token;
  const kunciMula = kunciAktif;
  const j = await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: akaunSync.refresh }) });
  if (kunciAktif !== kunciMula) throw new Error("dikunci");
  terimaToken(j);
  await simpanPeti(true);
  return akses.token;
}

async function sekaliSync() {
  const kunciMula = kunciAktif, tk = await token();
  for (let cuba = 0; cuba < 3; cuba++) {
    const [awan] = await api("/rest/v1/peti?select=isi,versi", {}, tk);
    let jauh = null;
    if (awan) {
      const s = nyahB64(awan.isi.garam);
      const k = awan.isi.garam === b64(garam) ? kunciAktif : await terbitKunci(rahsia, s);
      try {
        jauh = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nyahB64(awan.isi.iv) }, k, nyahB64(awan.isi.data))));
      } catch { throw new Error(t("Data di awan dienkripsi dengan password admin yang lain.", "Cloud data was encrypted with a different admin password.")); }
      if (kunciAktif !== kunciMula) return;
      garam = s; kunciAktif = k; // semua peranti guna kunci yang sama
    }
    if (!dibuka()) return;
    const sebelum = bentuk(kew);
    if (jauh) kew = gabung(kew, jauh.kew);
    const berubah = bentuk(kew) !== sebelum;
    await simpanPeti(true);
    if (berubah) segarSelepasSync();
    if (jauh && bentuk(jauh.kew) === bentuk(kew)) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, kunciAktif, new TextEncoder().encode(JSON.stringify({ kew })));
    const isi = { garam: b64(garam), iv: b64(iv), data: b64(data) };
    const kepala = { Prefer: "return=representation" };
    try {
      const hasil = awan
        ? await api(`/rest/v1/peti?versi=eq.${awan.versi}`, { method: "PATCH", headers: kepala, body: JSON.stringify({ isi, versi: awan.versi + 1, dikemas: new Date().toISOString() }) }, tk)
        : await api("/rest/v1/peti", { method: "POST", headers: kepala, body: JSON.stringify({ isi }) }, tk);
      if (hasil.length) return;
    } catch (e) { if (e.status !== 409) throw e; }
    // Peranti lain menyimpan serentak: ambil semula dan gabung.
  }
  throw new Error(t("Sync sibuk. Cuba lagi.", "Sync is busy. Try again."));
}
function sync() {
  if (!syncCfg || !dibuka() || !akaunSync.refresh) return Promise.resolve();
  if (sedangSync) { mahuLagi = true; return sedangSync; }
  setStatus(t("Sedang sync...", "Syncing..."));
  sedangSync = sekaliSync()
    .then(() => { if (dibuka()) setStatus(`✓ ${t("Disync", "Synced")} ${new Date().toLocaleTimeString("en-GB").slice(0, 5)}`); })
    .catch(e => { if (dibuka()) setStatus(`⚠️ ${t("Belum disync", "Not synced")}: ${e.message}`); })
    .finally(() => { sedangSync = null; if (mahuLagi) { mahuLagi = false; sync(); } });
  return sedangSync;
}
const jadualSync = () => { clearTimeout(masaSync); masaSync = setTimeout(sync, 800); };
function segarSelepasSync() {
  if (location.hash === "#admin-order" && $("#senaraiOrder")) lukisSenarai();
  if (["#admin-tempahan", "#admin-gaji"].includes(location.hash) && !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) papar();
  if (location.hash === "#admin-kewangan" && !["INPUT", "SELECT"].includes(document.activeElement?.tagName)) semulaKew();
}
addEventListener("online", () => sync());
document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });

function halamanSync() {
  const borangCfg = `<h2>${t("Sambungan Supabase", "Supabase connection")}</h2>
    <form id="cfgSync" class="kad">
      ${medanForm("url", "Project URL", `type="url" autocapitalize="none" placeholder="https://xxxx.supabase.co" value="${esc(syncCfg?.url || "")}"`)}
      ${medanForm("key", "Publishable key", `autocapitalize="none" autocomplete="off" placeholder="sb_publishable_..." value="${esc(syncCfg?.key || "")}"`)}
      <p class="nota">${t("Jangan sekali-kali guna secret key atau service_role key.", "Never use the secret key or service_role key.")}</p>
      <button class="btn putih penuh">${t("Muat turun", "Download")} sync-config.js</button>
    </form>`;
  return `<div class="sempit"><h1>Sync</h1>
    ${!syncCfg ? `<p class="nota">${t("Sync belum dipasang. Ikut langkah Supabase, kemudian isi di bawah dan upload sync-config.js.", "Sync is not set up. Follow the Supabase steps, then fill in below and upload sync-config.js.")}</p>` : akaunSync.refresh ? `<div class="kad">
      <p>${t("Peranti ini bersambung", "This device is connected")}: <b>${esc(akaunSync.emel || "")}</b></p><p id="statusSync" role="status">${esc(statusSync)}</p>
      <button type="button" class="btn penuh" data-s="sync">${t("Sync sekarang", "Sync now")}</button>
      <button type="button" class="btn putih penuh" data-s="putus">${t("Putuskan sync pada peranti ini", "Disconnect sync on this device")}</button></div>`
    : `<form id="masukSync" class="kad">
      <p>${t("Log masuk akaun sync (akaun yang anda cipta di Supabase).", "Log in to your sync account (the user you created in Supabase).")}</p>
      ${medanForm("emel", t("Emel", "Email"), 'type="email" autocapitalize="none" autocomplete="username"')}
      ${medanPwd("pwdSync", t("Password sync", "Sync password"), "current-password")}
      <p class="ralat" id="ralatSync" role="alert"></p>
      <button class="btn penuh">${t("Sambung", "Connect")}</button></form>`}
    ${borangCfg}</div>`;
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-s]");
  if (!b || !dibuka()) return;
  if (b.dataset.s === "sync") sync();
  if (b.dataset.s === "putus" && confirm(t("Putuskan sync pada peranti ini?", "Disconnect sync on this device?"))) {
    akaunSync = {}; akses = null; statusSync = ""; simpanPeti(true); papar();
  }
});
document.addEventListener("submit", async e => {
  const f = e.target;
  if (!dibuka()) return;
  if (f.id === "cfgSync") {
    const url = f.elements.url.value.trim().replace(/\/+$/, ""), key = f.elements.key.value.trim();
    let rahsiaKey = key.startsWith("sb_secret_");
    try { rahsiaKey = rahsiaKey || JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role !== "anon"; } catch {}
    if (rahsiaKey) return alert(t("Itu secret key. Guna publishable key sahaja.", "That is a secret key. Use the publishable key only."));
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !key) return alert(t("Semak Project URL dan publishable key.", "Check the Project URL and publishable key."));
    muatTurun("sync-config.js", `// Tetapan sync\nconst SYNC = ${JSON.stringify({ url, key })};\n`);
  }
  if (f.id === "masukSync") {
    const emel = f.elements.emel.value.trim(), r = $("#ralatSync");
    r.textContent = t("Sila tunggu...", "Please wait...");
    try {
      const j = await api("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: emel, password: f.elements.pwdSync.value }) });
      if (!dibuka()) return;
      akaunSync = { emel }; terimaToken(j);
      await simpanPeti(true); papar(); sync();
    } catch (x) { r.textContent = `${t("Gagal sambung", "Could not connect")}: ${x.message}`; }
  }
});
