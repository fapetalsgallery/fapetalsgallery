// Halaman dokumen, pratonton mesej WhatsApp dan notifikasi permintaan pelanggan
(() => {
  const HALAMAN = { "#admin-d-sh": "sh", "#admin-d-inv": "inv", "#admin-d-resit": "resit" };
  let cari = "";
  document.head.insertAdjacentHTML("beforeend", `<style>
  .tingkap{position:fixed;inset:0;z-index:200;background:rgba(43,34,38,.55);display:flex;align-items:center;justify-content:center;padding:14px}
  .tingkap>div{background:#fdf6ec;border-radius:16px;width:100%;max-width:440px;max-height:92vh;overflow:auto}
  .tingkap header{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#fbe4ea;font-weight:700}
  .tingkap section{padding:14px 16px}.tingkap img{width:100%;margin-bottom:8px}.tingkap textarea{width:100%;min-height:200px}
  </style>`);
  function tingkap(tajuk, isi) {
    $(".tingkap")?.remove();
    document.body.insertAdjacentHTML("beforeend", `<div class="tingkap" role="dialog" aria-modal="true"><div><header>${tajuk}<button type="button" class="ikon" data-tutup aria-label="${t("Tutup", "Close")}">✕</button></header><section>${isi}</section></div></div>`);
    return $(".tingkap");
  }
  addEventListener("hashchange", () => $(".tingkap")?.remove());

  function kadDok(jenis, j) {
    const d = `data-jenis="${jenis}" data-id="${j.id}"`;
    return `<div class="kad dokKad" data-cari="${esc(`${j.nama} ${j.tel} ${j.no} ${j.tarikh}`.toLowerCase())}"><b>${esc(j.no || "-")} · ${esc(j.nama)}</b><p>${esc(j.tarikh)}${baki(j) > 0 ? ` · ${t("Baki", "Balance")} ${rm(baki(j))}` : ""}</p>
      <button type="button" class="btn penuh" data-lihat ${d}>👁️ ${t("Lihat", "View")}</button>
      <button type="button" class="ikon" data-d="muat" ${d}>⬇️ PDF</button> <button type="button" class="ikon" data-d="kongsi" ${d}>📤 ${t("Kongsi PDF", "Share PDF")}</button>
      <a class="ikon" href="${esc(waPelanggan(j.tel, teksDok(jenis, j)))}">💬 WhatsApp</a>
      ${jenis === "inv" && baki(j) > 0 ? `<a class="ikon" href="${esc(waPelanggan(j.tel, `${t("Hai", "Hi")} ${j.nama}! 🌷\n\n${t("Peringatan mesra daripada FA Petals Gallery: baki pesanan", "A friendly reminder from FA Petals Gallery: the balance for order")} ${j.no || ""} ${t("sebanyak", "is")} ${rm(baki(j))}.\n\n${kew.tetapan?.bayaran || ""}`))}">💰 ${t("Peringatan baki", "Balance reminder")}</a>` : ""}</div>`;
  }
  function halaman(jenis) {
    const l = kew.jualan.filter(j => jenis !== "resit" || diterima(j) > 0).sort((a, b) => String(b.tarikh).localeCompare(a.tarikh));
    return `<div class="sempit"><h1>${t(tajukDok[jenis][1], tajukDok[jenis][2])} (${l.length})</h1><div id="butiranDok"></div>
      <input type="search" id="cariDok" placeholder="${t("Cari nama, telefon atau no. pesanan", "Search name, phone or order no.")}" value="${esc(cari)}">${l.map(j => kadDok(jenis, j)).join("")}</div>`;
  }
  const tapis = () => document.querySelectorAll(".dokKad").forEach(k => { k.hidden = !k.dataset.cari.includes(cari); });
  document.addEventListener("input", e => { if (e.target.id === "cariDok") { cari = e.target.value.toLowerCase(); tapis(); } });

  const paparAsal = papar;
  papar = function () {
    paparAsal();
    if (!dibuka()) return;
    // Maklumat invois dipindahkan dari Pesanan ke halaman Invois dan Sebut harga
    if (location.hash === "#admin-order") { $("#tetapanDok")?.previousElementSibling.remove(); $("#tetapanDok")?.remove(); }
    const jenis = HALAMAN[location.hash];
    if (!jenis) return;
    muatAset().catch(() => {});
    $("#halaman").innerHTML = barAdmin() + halaman(jenis);
    if (jenis !== "resit") {
      const s = document.createElement("div");
      s.innerHTML = halamanTempahan();
      const f = s.querySelector("#tetapanDok");
      if (f) $("#butiranDok").append(f.previousElementSibling, f);
    }
    tapis();
  };

  // Lihat dokumen
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-lihat]");
    if (!b || !dibuka()) return;
    const j = kew.jualan.find(x => x.id === b.dataset.id), jenis = b.dataset.jenis;
    const w = tingkap(t(tajukDok[jenis][1], tajukDok[jenis][2]), t("Sedang disediakan...", "Preparing..."));
    try {
      const aset = await muatAset();
      w.querySelector("section").innerHTML = lukisDok(jenis, j, aset[jenis]).map(c => `<img src="${c.toDataURL("image/jpeg", .85)}" alt="">`).join("");
    } catch (err) {
      // Tunjuk punca: fail templat / font yang tiada di website, atau mesej ralat
      const fail = ["dok-sh.jpg", "dok-inv.jpg", "dok-resit.jpg", "dok-teks.ttf", "dok-nama.ttf"];
      const tiada = (await Promise.all(fail.map(f => fetch(f, { cache: "no-store" }).then(r => r.ok ? "" : f, () => f)))).filter(Boolean);
      w.querySelector("section").textContent = `${t("Dokumen tidak dapat dipaparkan.", "Could not show the document.")} ${tiada.length ? t("Fail ini tiada di website: ", "Missing from the website: ") + tiada.join(", ") : String(err?.message || err?.type || err)}`;
    }
  });

  // Semak mesej sebelum dihantar (baki, tempahan, sebut harga, invois, resit)
  document.addEventListener("click", e => {
    const a = e.target.closest('#halaman a[href^="https://wa.me/"]');
    if (!a || !location.hash.startsWith("#admin") || !dibuka()) return;
    e.preventDefault();
    const url = new URL(a.href), no = url.pathname.slice(1), sama = x => String(x || "").replace(/\D/g, "").replace(/^0/, "60") === no;
    const id = a.closest(".kad")?.querySelector("[data-id]")?.dataset.id;
    const j = kew.jualan.find(x => x.id === id) || kew.jualan.find(x => no && sama(x.tel));
    const w = tingkap(t("Semak mesej", "Check message"), `<p><small>${t("KEPADA", "TO")}</small><br><b>${esc(j?.nama || "-")}</b><br>${esc(j?.tel || no)}</p>
      ${j && id ? `<p>${t("Baki", "Balance")}: <b>${rm(baki(j))}</b></p>` : ""}
      <label>${t("Mesej (boleh diubah)", "Message (edit before sending)")}<textarea></textarea></label>
      <div class="pilih2"><button type="button" class="btn putih" data-salin>${t("Salin", "Copy")}</button><button type="button" class="btn" data-hantar>${t("Hantar WhatsApp", "Send WhatsApp")}</button></div>`);
    const kotak = w.querySelector("textarea");
    kotak.value = url.searchParams.get("text") || "";
    w.querySelector("[data-salin]").onclick = ev => navigator.clipboard.writeText(kotak.value).then(() => { ev.target.textContent = t("Disalin ✓", "Copied ✓"); }, () => kotak.select());
    w.querySelector("[data-hantar]").onclick = () => window.open(`https://wa.me/${no}?text=${encodeURIComponent(kotak.value)}`, "_blank", "noopener");
  }, true);

  // Pelanggan: notifikasi selepas menekan butang hantar pesanan
  document.addEventListener("click", e => {
    const a = e.target.closest('#halaman a.btn.wa[href^="https://wa.me/"]');
    if (!a || !location.hash.startsWith("#/order/")) return;
    a.target = "_blank";
    const teks = new URL(a.href).searchParams.get("text") || "", ambil = r => esc(teks.match(r)?.[1] || "");
    const nama = ambil(/(?:Nama|Name): (.*?) \(/), tarikh = ambil(/(?:Tarikh|Date): (\S+)/);
    setTimeout(() => tingkap(`${t("Permintaan disediakan", "Request ready")} ✓`, `<p style="font-size:40px;text-align:center">🌷</p><p style="text-align:center">${t("Terima kasih", "Thank you")}, <b>${nama}</b>!<br>${t("Permintaan anda untuk", "Your request for")} <b>${tarikh}</b>: ${t("tekan Send di WhatsApp untuk menghantarnya. Kami akan sahkan melalui WhatsApp.", "tap Send in WhatsApp to submit it. We'll confirm via WhatsApp.")}</p>
      <div class="pilih2"><a class="btn putih" target="_blank" rel="noopener" href="${esc(a.href)}">WhatsApp</a><button type="button" class="btn" data-tutup>${t("Selesai", "Done")}</button></div>`), 0);
  });
  document.addEventListener("click", e => { if (e.target.closest("[data-tutup]") || e.target.classList.contains("tingkap")) $(".tingkap")?.remove(); });
})();
