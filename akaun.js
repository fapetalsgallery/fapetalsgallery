// Log masuk admin. admin.js menyimpan cap (hash) ID+password, bukan password.
// Data pelanggan dan kewangan dienkripsi (AES-GCM) dengan password,
// disimpan dalam telefon ini sahaja. Tiada password disimpan dalam kod atau storan.
let kunciAktif = null, garam = null, antrian = Promise.resolve(), masaKunci;
const dibuka = () => !!kunciAktif;
const peti = () => baca("fa_peti", null);
const b64 = buf => { const a = new Uint8Array(buf); let s = ""; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
const nyahB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const kewKosong = () => ({ kos: {}, belian: [], jualan: [] });
const sahData = d => d && typeof d.kos === "object" && Array.isArray(d.belian) && Array.isArray(d.jualan);
const sahPeti = p => p && p.garam && p.iv && p.data;

async function terbitKunci(pwd, s) {
  const asas = await crypto.subtle.importKey("raw", new TextEncoder().encode(pwd), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: s, iterations: 310000, hash: "SHA-256" }, asas, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
let pengguna = "", failAdmin = "", rahsia = "", akaunSync = {}; // rahsia = password, dalam memori sahaja
const kunciAdmin = typeof ADMIN === "undefined" ? null : ADMIN;
async function capAdmin(nama, pwd, s) {
  const asas = await crypto.subtle.importKey("raw", new TextEncoder().encode(nama.toLowerCase() + "\n" + pwd), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: s, iterations: 310000, hash: "SHA-256" }, asas, 256));
}
async function logMasuk(nama, pwd, baru) {
  if (kunciAdmin) {
    if (await capAdmin(nama, pwd, nyahB64(kunciAdmin.garam)) !== kunciAdmin.cap) throw new Error("salah");
    if (!peti()) await daftar(nama, pwd);
    else await masuk(nama, pwd).catch(() => { throw new Error("lama"); });
  } else {
    await (baru ? daftar(nama, pwd) : masuk(nama, pwd));
    const s = crypto.getRandomValues(new Uint8Array(16));
    failAdmin = `// Kunci admin\nconst ADMIN = ${JSON.stringify({ garam: b64(s), cap: await capAdmin(nama, pwd, s) })};\n`;
  }
}
function simpanPeti(tanpaSync) {
  if (!kunciAktif) return Promise.resolve();
  const kunci = kunciAktif, s = garam, teks = new TextEncoder().encode(JSON.stringify({ pengguna, kew, sync: akaunSync }));
  if (!tanpaSync) jadualSync();
  antrian = antrian.then(async () => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, kunci, teks);
    localStorage.setItem("fa_peti", JSON.stringify({ garam: b64(s), iv: b64(iv), data: b64(data) }));
  }).catch(() => alert(t("Gagal disimpan. Semak storan browser (jangan guna mod private).", "Could not save. Check browser storage (do not use private mode).")));
  return antrian;
}

async function daftar(nama, pwd) {
  garam = crypto.getRandomValues(new Uint8Array(16));
  kunciAktif = await terbitKunci(pwd, garam);
  pengguna = nama.toLowerCase(); rahsia = pwd; akaunSync = {};
  const lama = baca("fa_kewangan", null); // data versi sebelum ini
  kew = sahData(lama) ? lama : kewKosong();
  await simpanPeti(true);
  if (peti()) localStorage.removeItem("fa_kewangan");
}
async function masuk(nama, pwd) {
  const p = peti();
  const s = nyahB64(p.garam), kunci = await terbitKunci(pwd, s);
  const isi = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nyahB64(p.iv) }, kunci, nyahB64(p.data))));
  if (isi.pengguna !== nama.toLowerCase() || !sahData(isi.kew)) throw new Error("salah");
  kunciAktif = kunci; garam = s; pengguna = isi.pengguna; kew = isi.kew; rahsia = pwd; akaunSync = isi.sync || {};
}
function kunci() {
  kunciAktif = null; edKira = null; bahanEdit = null; failAdmin = ""; kew = kewKosong(); barisJual = []; editId = null; cariPesanan = ""; pengguna = ""; rahsia = ""; akaunSync = {}; akses = null; statusSync = "";
  clearTimeout(masaSync);
  clearTimeout(masaKunci);
  if (location.hash.startsWith("#admin")) papar();
}
// Kunci automatik selepas 10 minit tanpa aktiviti.
let aktif = Date.now();
function sentuh() {
  if (!kunciAktif) return;
  aktif = Date.now();
  clearTimeout(masaKunci);
  masaKunci = setTimeout(kunci, 600000);
}
["click", "input", "scroll"].forEach(n => addEventListener(n, sentuh, true));
document.addEventListener("visibilitychange", () => { if (kunciAktif && Date.now() - aktif > 600000) kunci(); });

const medanPwd = (nama, label, auto) => `<label>${label}<span class="pwd"><input name="${nama}" type="password" autocomplete="${auto}" autocapitalize="none"><button type="button" class="ikon" data-tengok aria-pressed="false" aria-label="${t("Tunjuk password", "Show password")}">👁️</button></span></label>`;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-tengok]");
  if (!b) return;
  e.preventDefault();
  const i = b.parentElement.querySelector("input"), tunjuk = i.type === "password";
  i.type = tunjuk ? "text" : "password";
  b.textContent = tunjuk ? "🙈" : "👁️";
  b.setAttribute("aria-pressed", tunjuk);
});
function halamanMasuk() {
  const baru = !kunciAdmin && !peti();
  return `<div class="sempit"><h1>${baru ? t("Cipta akaun admin", "Create admin account") : t("Log masuk admin", "Admin log in")}</h1>
    ${baru ? `<p class="nota">${t("Simpan password ini di tempat selamat. Jika lupa, data TIDAK boleh dipulihkan.", "Keep this password somewhere safe. If you forget it, the data CANNOT be recovered.")}</p>` : ""}
    <form id="${baru ? "daftar" : "masuk"}" class="kad">
      <label>${t("Nama pengguna", "Username")}<input name="pengguna" autocomplete="username" autocapitalize="none"></label>
      ${medanPwd("pwd", "Password", baru ? "new-password" : "current-password")}
      ${baru ? medanPwd("pwd2", t("Ulang password", "Repeat password"), "new-password") : ""}
      <p class="ralat" id="ralatMasuk" role="alert"></p>
      <button class="btn penuh">${baru ? t("Cipta akaun", "Create account") : t("Log masuk", "Log in")}</button>
    </form>
    <label>${t("Pulihkan daripada fail backup", "Restore from a backup file")}<input type="file" id="pulihPeti" accept=".json,application/json"></label></div>`;
}
const barAdmin = () => `${failAdmin ? `<div class="sempit kad"><p class="ralat"><b>${t("Penting: admin belum dikunci.", "Important: admin is not locked yet.")}</b></p><p>${t("Muat turun admin.js dan upload ke GitHub. Selepas itu hanya ID dan password anda boleh log masuk di website.", "Download admin.js and upload it to GitHub. After that only your ID and password can log in on the website.")}</p><button type="button" class="btn penuh" data-muat-admin>${t("Muat turun", "Download")} admin.js</button></div>` : ""}<div class="sempit pilihan"><a class="ikon" href="#admin">${t("Kedai", "Shop")}</a><a class="ikon" href="#admin-order">${t("Pesanan", "Orders")}</a><a class="ikon" href="#admin-tempahan">${t("Tempahan", "Bookings")}</a><a class="ikon" href="#admin-bahan">${t("Bahan", "Materials")}</a><a class="ikon" href="#admin-kos">${t("Kalkulator", "Costing")}</a><a class="ikon" href="#admin-gaji">${t("Gaji", "Payroll")}</a><a class="ikon" href="#admin-kewangan">${t("Kewangan", "Finance")}</a><a class="ikon" href="#admin-media">Media</a><a class="ikon" href="#admin-sync">Sync</a><button type="button" class="ikon" data-kunci-akaun>🔒 ${t("Log keluar", "Log out")}</button></div>${peringatanAdmin()}`;

document.addEventListener("click", e => {
  if (e.target.closest("[data-kunci-akaun]")) kunci();
  if (e.target.closest("[data-muat-admin]")) muatTurun("admin.js", failAdmin);
});
document.addEventListener("submit", async e => {
  const f = e.target;
  if (f.id !== "daftar" && f.id !== "masuk") return;
  const nama = f.elements.pengguna.value.trim(), pwd = f.elements.pwd.value, r = $("#ralatMasuk");
  if (!nama || !pwd) return r.textContent = t("Isi nama pengguna dan password.", "Enter a username and password.");
  if (f.id === "daftar" && pwd.length < 10) return r.textContent = t("Password mesti sekurang-kurangnya 10 aksara.", "Password needs at least 10 characters.");
  if (f.id === "daftar" && pwd !== f.elements.pwd2.value) return r.textContent = t("Password tidak sama.", "Passwords do not match.");
  r.textContent = t("Sila tunggu...", "Please wait...");
  try {
    await logMasuk(nama, pwd, f.id === "daftar");
  } catch (x) {
    r.textContent = x.message === "lama" ? t("Data dalam telefon ini menggunakan password lama. Pulihkan backup yang sepadan.", "Data on this phone uses an old password. Restore a matching backup.") : t("Nama pengguna atau password salah.", "Wrong username or password.");
    return;
  }
  if (dibuka()) { sentuh(); papar(); sync(); }
});
document.addEventListener("change", e => {
  if (e.target.id !== "pulihPeti" || !e.target.files[0]) return;
  e.target.files[0].text().then(isi => {
    let p; try { p = JSON.parse(isi); } catch {}
    if (!sahPeti(p)) return alert(t("Fail backup tidak sah.", "Invalid backup file."));
    if (peti() && !confirm(t("Ganti semua data dalam telefon ini dengan backup?", "Replace all data on this phone with the backup?"))) return;
    simpan("fa_peti", p); kunci(); papar();
    alert(t("Backup dimasukkan. Log masuk dengan password backup itu.", "Backup loaded. Log in with that backup's password."));
  });
});
