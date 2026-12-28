// Tukar password dan pemulihan password melalui emel.
(() => {
  const gabungSalinan = { Prefer: "resolution=merge-duplicates,return=representation" };
  const simpanCloud = (jadual, isi, tk) => api("/rest/v1/" + jadual, { method: "POST", headers: gabungSalinan, body: JSON.stringify(isi) }, tk);
  const guna = k => { if (k?.cap) { kunciAdmin = { garam: k.garam, cap: k.cap }; simpan("fa_admin", kunciAdmin); } };
  guna(baca("fa_admin", null));
  if (syncCfg) api("/rest/v1/admin_kunci?select=garam,cap", { cache: "no-store" }).then(r => guna(r[0])).catch(() => {});

  // Pautan dari emel: #access_token=...&type=recovery
  const q = new URLSearchParams(location.hash.slice(1));
  let pulih = q.get("type") === "recovery" ? { token: q.get("access_token"), refresh: q.get("refresh_token") } : null;
  if (pulih) history.replaceState(null, "", location.pathname + "#admin");

  async function bina(kataLaluan, data) {
    const s = crypto.getRandomValues(new Uint8Array(16)), k = await terbitKunci(kataLaluan, s);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const isi = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify({ kew: data })));
    return { s, k, awan: { garam: b64(s), iv: b64(iv), data: b64(isi) } };
  }
  async function kunciBaru(nama, kataLaluan) {
    const s = crypto.getRandomValues(new Uint8Array(16));
    return { id: 1, garam: b64(s), cap: await capAdmin(nama, kataLaluan, s) };
  }
  async function tulisPeti(isi, tk) {
    const [lama] = await api("/rest/v1/peti?select=versi", {}, tk);
    const h = await api(lama ? `/rest/v1/peti?versi=eq.${lama.versi}` : "/rest/v1/peti", { method: lama ? "PATCH" : "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(lama ? { isi, versi: lama.versi + 1, dikemas: new Date().toISOString() } : { isi }) }, tk);
    if (!h.length) throw new Error(t("Data awan tidak dapat dikemas kini.", "Could not update the cloud data."));
  }

  // Salinan pemulihan (hanya akaun anda boleh baca)
  let terakhir = "";
  setInterval(async () => {
    if (!dibuka() || !syncCfg || !akaunSync.refresh || !statusSync.startsWith("✓")) return;
    const salinan = { nama: pengguna, kew }, teks = JSON.stringify(salinan);
    if (teks === terakhir) return;
    try { await simpanCloud("admin_akaun", { salinan }, await token()); terakhir = teks; } catch {}
  }, 10000);

  // Peranti lain selepas password ditukar: simpan data lama ke tepi, kemudian ambil dari awan
  const masukAsal = logMasuk;
  logMasuk = async function (nama, pwd, baru) {
    try { return await masukAsal(nama, pwd, baru); }
    catch (e) {
      if (e.message !== "lama" || !confirm(t("Password sudah ditukar di peranti lain. Simpan data lama telefon ini ke tepi dan mula semula dengan data awan? (Selepas ini sambung semula di menu Sync.)", "The password was changed elsewhere. Set this phone's old data aside and start again from the cloud? (Reconnect in the Sync menu afterwards.)"))) throw e;
      localStorage.setItem("fa_peti_lama", localStorage.getItem("fa_peti"));
      await daftar(nama, pwd);
    }
  };

  async function tukarPassword(lama, baru) {
    if (lama !== rahsia) throw new Error(t("Password lama salah.", "Old password is wrong."));
    if (!akaunSync.refresh) throw new Error(t("Sambungkan menu Sync dahulu.", "Connect the Sync menu first."));
    await sync();
    if (!statusSync.startsWith("✓")) throw new Error(statusSync);
    const tk = await token();
    // Pastikan jadual wujud dan boleh ditulis sebelum mengubah apa-apa
    await simpanCloud("admin_akaun", { salinan: { nama: pengguna, kew } }, tk);
    await simpanCloud("admin_kunci", { id: 1, ...kunciAdmin }, tk);
    muatTurun(`backup-sebelum-tukar-password.json`, localStorage.getItem("fa_peti"));
    const b = await bina(baru, kew), k = await kunciBaru(pengguna, baru), asal = await bina(lama, kew);
    await tulisPeti(b.awan, tk);
    try { await simpanCloud("admin_kunci", k, tk); }
    catch (e) { await tulisPeti(asal.awan, tk); throw e; }
    garam = b.s; kunciAktif = b.k; rahsia = baru; guna(k);
    await simpanPeti(true);
  }

  async function pulihkan(baru) {
    const tk = pulih.token;
    const [r] = await api("/rest/v1/admin_akaun?select=salinan", {}, tk);
    if (!r) throw new Error(t("Tiada salinan pemulihan untuk emel ini.", "No recovery copy for this email."));
    const { nama, kew: data } = r.salinan, b = await bina(baru, data), k = await kunciBaru(nama, baru);
    await simpanCloud("admin_kunci", k, tk);
    await tulisPeti(b.awan, tk);
    // Password akaun Sync ditukar kepada password yang sama
    const u = await api("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: baru }) }, tk).catch(e => { if (e.status !== 422) throw e; });
    if (localStorage.getItem("fa_peti")) localStorage.setItem("fa_peti_lama", localStorage.getItem("fa_peti"));
    garam = b.s; kunciAktif = b.k; pengguna = nama; rahsia = baru; kew = data; akaunSync = { emel: u?.email, refresh: pulih.refresh }; guna(k);
    await simpanPeti(true);
    pulih = null;
  }

  const borang = (id, tajuk, medan, tombol) => `<form id="${id}" class="kad"><h2>${tajuk}</h2>${medan}<p class="ralat" role="alert"></p><button class="btn penuh">${tombol}</button></form>`;
  const duaBaru = () => medanPwd("baru", t("Password baharu (min. 10 aksara)", "New password (min. 10 characters)"), "new-password") + medanPwd("ulang", t("Ulang password baharu", "Repeat new password"), "new-password");

  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (!location.hash.startsWith("#admin")) return;
    if (pulih) { $("#halaman").innerHTML = `<div class="sempit">${borang("pulihPwd", t("Set password baharu", "Set a new password"), duaBaru(), "Save")}</div>`; return; }
    if (!dibuka()) {
      if ($("#masuk")) {
        $("#pulihPeti")?.closest("label").remove(); // dipindahkan ke Settings
        $("#masuk .btn.penuh").insertAdjacentHTML("afterend", `<button type="button" data-lupa style="display:block;margin:10px auto 0;background:none;border:0;text-decoration:underline;font-size:13px;cursor:pointer;color:inherit">${t("Lupa password?", "Forgot password?")}</button>`);
      }
      $("#halaman .sempit").insertAdjacentHTML("beforeend", borang("lupaPwd", t("Lupa password?", "Forgot password?"), `<label>${t("Emel akaun Sync", "Sync account email")}<input type="email" name="emel" required></label>`, t("Hantar pautan ke emel", "Email me a link")));
      $("#lupaPwd").hidden = !!$("#masuk");
      return;
    }
    if (location.hash === "#admin-tetapan") $("#halaman").innerHTML = barAdmin() + `<div class="sempit"><h1>Settings</h1>${borang("tukarPwd", t("Tukar password", "Change password"), medanPwd("lama", t("Password lama", "Old password"), "current-password") + duaBaru(), "Save")}<div class="kad"><h2>Backup</h2><label>${t("Pulihkan daripada fail backup", "Restore from a backup file")}<input type="file" id="pulihPeti" accept=".json,application/json"></label></div></div>`;
    $("#halaman .pilihan")?.insertAdjacentHTML("beforeend", `<a class="ikon" href="#admin-tetapan">⚙️ Settings</a>`);
  };

  document.addEventListener("click", e => {
    if (!e.target.closest("[data-lupa]")) return;
    const f = $("#lupaPwd");
    f.hidden = !f.hidden;
    if (!f.hidden) f.elements.emel.focus();
  });
  document.addEventListener("submit", async e => {
    const f = e.target;
    if (!["lupaPwd", "tukarPwd", "pulihPwd"].includes(f.id)) return;
    e.preventDefault();
    const r = f.querySelector(".ralat"), tombol = f.querySelector(".btn"), v = n => f.elements[n]?.value;
    if (f.id !== "lupaPwd" && (v("baru").length < 10 || v("baru") !== v("ulang"))) return r.textContent = t("Password mesti sekurang-kurangnya 10 aksara dan sama.", "Passwords need 10+ characters and must match.");
    tombol.disabled = true; r.textContent = t("Sila tunggu...", "Please wait...");
    try {
      if (f.id === "lupaPwd") {
        await api("/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", body: JSON.stringify({ email: v("emel") }) });
        r.textContent = t("Jika emel itu berdaftar, pautan telah dihantar.", "If that email is registered, a link has been sent.");
      } else {
        if (f.id === "tukarPwd") await tukarPassword(v("lama"), v("baru")); else await pulihkan(v("baru"));
        alert(t("Password sudah ditukar.", "Password changed.")); location.hash = "#admin"; papar();
      }
    } catch (x) { r.textContent = x.message; }
    tombol.disabled = false;
  });
})();
