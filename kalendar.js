// Kalendar tarikh untuk customer dan admin. Tarikh penuh disimpan dalam jadual.js.
const jadualAsal = typeof JADUAL === "undefined" ? { awal: 1, tutup: [] } : JADUAL;
const asalJadual = JSON.stringify(jadualAsal);
let drafJadual = baca("fa_drafjadual", null);
if (!drafJadual || drafJadual.asal !== asalJadual) drafJadual = { asal: asalJadual, data: JSON.parse(asalJadual) };

const isoTarikh = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const tarikhAwal = () => { const d = new Date(); d.setDate(d.getDate() + jadualAsal.awal); return isoTarikh(d); };
const tarikhKosong = s => !!s && s >= tarikhAwal() && !jadualAsal.tutup.includes(s);
const namaBulan = (y, m) => new Date(y, m, 1).toLocaleDateString(bahasa === "ms" ? "ms-MY" : "en-MY", { month: "long", year: "numeric" });

const kotakKalendar = mod => `<div class="kalendar" data-mod="${mod}" data-geser="0"></div>${mod === "pilih" ? '<input type="hidden" name="tarikh">' : ""}`;

function lukisKalendar(el) {
  const admin = el.dataset.mod === "admin", geser = Number(el.dataset.geser);
  const kini = new Date(), mula = new Date(kini.getFullYear(), kini.getMonth() + geser, 1);
  const y = mula.getFullYear(), m = mula.getMonth();
  const dipilih = admin ? "" : el.closest("form").elements.tarikh.value;
  const hari = bahasa === "ms" ? ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let sel = "<span></span>".repeat(mula.getDay());
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const s = isoTarikh(new Date(y, m, d));
    const penuh = (admin ? drafJadual.data : jadualAsal).tutup.includes(s);
    const mati = admin ? s < isoTarikh(kini) : !tarikhKosong(s);
    sel += `<button type="button" data-hari="${s}" class="${penuh ? "penuh-hari" : ""} ${s === dipilih ? "dipilih" : ""}" ${mati ? "disabled" : ""} aria-label="${s}${penuh ? " " + t("penuh", "full") : ""}">${d}</button>`;
  }
  el.innerHTML = `<div class="tajuk"><button type="button" class="ikon" data-bulan="-1" ${geser <= 0 ? "disabled" : ""} aria-label="${t("Bulan sebelum", "Previous month")}">‹</button><b>${namaBulan(y, m)}</b><button type="button" class="ikon" data-bulan="1" ${geser >= 11 ? "disabled" : ""} aria-label="${t("Bulan depan", "Next month")}">›</button></div>
    <div class="hari">${hari.map(h => `<small>${h}</small>`).join("")}${sel}</div>
    <p><small>${admin ? t("Tekan tarikh untuk tanda penuh (merah) atau buka semula.", "Tap a date to mark it full (red) or reopen it.")
      : dipilih ? `${t("Tarikh dipilih", "Selected date")}: <b>${dipilih}</b>` : t("Pilih tarikh. Merah = penuh. Tarikh disahkan oleh kedai melalui WhatsApp.", "Pick a date. Red = fully booked. The shop confirms your date on WhatsApp.")}</small></p>`;
}
const lukisSemuaKalendar = () => document.querySelectorAll(".kalendar").forEach(lukisKalendar);

document.addEventListener("click", e => {
  const b = e.target.closest(".kalendar button");
  if (!b) return;
  const el = b.closest(".kalendar");
  if (b.dataset.bulan) el.dataset.geser = Number(el.dataset.geser) + Number(b.dataset.bulan);
  else if (el.dataset.mod === "pilih") el.closest("form").elements.tarikh.value = b.dataset.hari;
  else {
    const list = drafJadual.data.tutup, s = b.dataset.hari;
    drafJadual.data.tutup = list.includes(s) ? list.filter(x => x !== s) : [...list, s].sort();
    simpan("fa_drafjadual", drafJadual);
  }
  lukisKalendar(el);
});
