// Rekod pesanan pelanggan (dalam peti terenkripsi). Jualan yang sudah dibayar dikira dalam Kewangan.
let editId = null, cariPesanan = "";
const STATUS_O = [["sebutharga", "Sebut harga", "Quotation"], ["baru", "Baharu", "New"], ["siap", "Sedang disediakan", "In progress"], ["selesai", "Selesai", "Completed"], ["batal", "Dibatalkan", "Cancelled"]];
const jumlahItem = j => j.item.reduce((s, i) => s + i.harga * i.qty, 0) - (j.diskaun || 0);
const kosOrder = j => j.item.reduce((s, i) => s + (i.kos || 0) * i.qty, 0);
const tiadaKos = j => j.item.some(i => i.kos === null);

function lukisSenarai() {
  const q = cariPesanan.toLowerCase();
  const list = kew.jualan.filter(j => !q || [j.nama, j.tel, j.no, j.alamat, j.tarikh, j.perlu].join(" ").toLowerCase().includes(q))
    .sort((a, b) => b.tarikh.localeCompare(a.tarikh));
  $("#senaraiOrder").innerHTML = list.slice(0, 100).map(j => {
    const s = STATUS_O.find(x => x[0] === j.status) || STATUS_O.find(x => x[0] === "selesai"), dibayar = j.bayar !== false;
    return `<details class="kad"><summary><b>${esc(j.nama || t("(tiada nama)", "(no name)"))}</b> · ${rm(jumlahItem(j) + (j.pos || 0))}<br><small>${esc(j.tarikh)} · ${t(s[1], s[2])} · ${dibayar ? t("Dibayar", "Paid") : j.deposit ? `Deposit ${rm(j.deposit)}` : t("Belum bayar", "Unpaid")}</small></summary>
      <p>${j.no ? `${t("No. pesanan", "Order no.")}: ${esc(j.no)}<br>` : ""}${t("Telefon", "Phone")}: ${esc(j.tel || "-")}<br>${t("Alamat", "Address")}: ${esc(j.alamat || "-")}<br>${t("Tarikh diperlukan", "Date needed")}: ${esc(j.perlu || "-")}${j.nota ? `<br>${t("Nota", "Notes")}: ${esc(j.nota)}` : ""}</p>
      ${j.item.map(i => `<p class="jumlah"><span>[${esc(i.kod)}] ${esc(i.nama)} x ${i.qty}</span><span>${rm(i.harga * i.qty)}</span></p>`).join("")}
      ${j.diskaun ? `<p class="jumlah"><span>${t("Diskaun", "Discount")}</span><span>- ${rm(j.diskaun)}</span></p>` : ""}
      <p class="jumlah"><span>${t("Caj pos", "Shipping")}</span><span>${rm(j.pos || 0)}</span></p>
      <p class="jumlah"><span>${t("Harga order", "Order price")}</span><span>${rm(jumlahItem(j) + (j.pos || 0))}</span></p>
      <p class="jumlah"><span>${t("Costing order", "Order cost")}</span><span>${rm(kosOrder(j))}${tiadaKos(j) ? " ⚠️" : ""}</span></p>
      <p class="jumlah besar"><span>${t("Untung (tanpa pos)", "Profit (excl. shipping)")}</span><span>${duit(jumlahItem(j) - kosOrder(j))}</span></p>
      ${tiadaKos(j) ? `<p class="ralat">${t("⚠️ Ada item tiada harga kos.", "⚠️ Some items have no cost price.")}</p>` : ""}
      ${butangDok(j)}
      <button type="button" class="ikon" data-o="edit" data-id="${j.id}">✏️ Edit</button>
      <button type="button" class="ikon" data-o="padam" data-id="${j.id}">🗑️ ${t("Padam", "Delete")}</button></details>`;
  }).join("") || `<p>${t("Tiada pesanan.", "No orders.")}</p>`;
}

function halamanPesanan() {
  const kini = isoTarikh(new Date());
  return `<div class="sempit"><h1>${t("Pesanan Pelanggan", "Customer Orders")}</h1>
  <form id="kewJual" class="kad">
    <h2 id="tajukOrder">${t("Tambah pesanan", "Add an order")}</h2>
    <label>${t("Tampal mesej pesanan WhatsApp (pilihan)", "Paste a WhatsApp order message (optional)")}<textarea id="tampal" rows="3"></textarea></label>
    <button type="button" class="btn putih penuh" data-o="baca">${t("Baca mesej", "Read message")}</button>
    ${medanForm("nama", t("Nama customer", "Customer name"), 'autocomplete="off"')}
    ${medanForm("tel", t("No. telefon", "Phone number"), 'type="tel" autocomplete="off"')}
    <label>${t("Alamat", "Address")}<textarea name="alamat"></textarea></label>
    <div class="dua">${medanForm("tarikh", t("Tarikh order", "Order date"), `type="date" value="${kini}"`)}${medanForm("perlu", t("Tarikh diperlukan", "Date needed"), 'type="date"')}</div>
    ${medanForm("no", t("No. pesanan (pilihan)", "Order no. (optional)"))}
    <h3>${t("Item order", "Order items")}</h3>
    <label>${t("Kod item, atau nama untuk custom", "Item code, or a name for custom work")}<input name="kod" list="senaraiKod"></label>
    <datalist id="senaraiKod">${[...drafStok.data, ...TETAPAN.produk].map(p => `<option value="${esc(p.kod)}">${esc(p.nama)}</option>`).join("")}</datalist>
    <div class="dua">${medanForm("qty", t("Kuantiti", "Quantity"), 'inputmode="numeric" value="1"')}${medanForm("harga", t("Harga seunit", "Unit price"), `inputmode="decimal" placeholder="${t("ikut katalog", "from catalogue")}"`)}</div>
    ${medanForm("kos", t("Costing seunit (kosong = ikut harga kos item)", "Unit cost (blank = item cost price)"), 'inputmode="decimal"')}
    <button type="button" class="btn putih penuh" data-o="tambahbaris">+ ${t("Tambah item", "Add item")}</button>
    <div id="barisJual"></div>
    ${medanForm("diskaun", t("Diskaun (RM, pilihan)", "Discount (RM, optional)"), 'inputmode="decimal"')}
    ${medanForm("pos", t("Caj pos (RM)", "Shipping fee (RM)"), 'inputmode="decimal"')}
    <label>Status<select name="status">${STATUS_O.map(s => `<option value="${s[0]}" ${s[0] === "baru" ? "selected" : ""}>${t(s[1], s[2])}</option>`).join("")}</select></label>
    ${medanForm("deposit", t("Deposit diterima, sudah disemak (RM)", "Deposit received and checked (RM)"), 'inputmode="decimal"')}
    <label><input type="checkbox" name="bayar">${t("Bayaran PENUH sudah disemak dan diterima", "FULL payment checked and received")}</label>
    <label>${t("Nota", "Notes")}<textarea name="nota"></textarea></label>
    <button class="btn penuh">${t("Simpan pesanan", "Save order")}</button>
    <button type="button" class="btn putih penuh" data-o="batal">${t("Kosongkan borang", "Clear form")}</button>
  </form>
  <h2>${t("Senarai pesanan", "Order list")} (${kew.jualan.length})</h2>
  <input id="cariPesanan" type="search" placeholder="${t("Cari nama, telefon, tarikh...", "Search name, phone, date...")}" value="${esc(cariPesanan)}">
  <div id="senaraiOrder"></div></div>`;
}
const semulaPesanan = () => { editId = null; barisJual = []; const y = scrollY; papar(); scrollTo(0, y); };

document.addEventListener("click", e => {
  const b = e.target.closest("[data-o]");
  if (!b || !dibuka()) return;
  const { o, id } = b.dataset, f = $("#kewJual");
  if (o === "tambahbaris") ambilBaris(f);
  if (o === "batal") semulaPesanan();
  if (o === "baca") {
    const teks = $("#tampal").value;
    const jumpa = [...teks.matchAll(/\[([^\]]+)\][^\n]*? x (\d+) = RM ?([\d.]+)/g)];
    const ambil = re => (teks.match(re) || [, ""])[1].trim();
    const orang = teks.match(/^(?:Nama|Name): (.*?) \(([^)]*)\)/m);
    if (!jumpa.length && !orang) return alert(t("Tiada maklumat pesanan dijumpai.", "No order details found."));
    if (orang) { f.elements.nama.value = orang[1]; f.elements.tel.value = orang[2]; }
    const penerima = ambil(/^(?:Penerima|Recipient): (.*)$/m);
    f.elements.alamat.value = [penerima, ambil(/^(?:Alamat|Address): (.*)$/m)].filter(Boolean).join(", ");
    f.elements.perlu.value = ambil(/^(?:Tarikh|Date): (\d{4}-\d{2}-\d{2})/m);
    f.elements.no.value = ambil(/(FA-[A-Z0-9]{6})/);
    f.elements.pos.value = ambil(/^(?:Caj pos|Shipping): RM ?([\d.]+)/m);
    f.elements.nota.value = [["Design"], ["Warna|Colours"], ["Reben / ucapan|Ribbon / message"], ["Bajet|Budget"], ["Nota|Notes"], ["Kad ucapan / arahan|Message / instructions"]]
      .map(([k]) => (teks.match(new RegExp(`^(?:${k}): .*$`, "m")) || [""])[0]).filter(Boolean).join("; ");
    barisJual = jumpa.map(m => barisItem(m[1], +m[2], +m[3] / +m[2], null));
    lukisBarisJual();
  }
  if (o === "padam" && confirm(t("Padam pesanan ini?", "Delete this order?"))) {
    kew.jualan = kew.jualan.filter(j => j.id !== id); kew.padam = { ...kew.padam, [id]: Date.now() }; simpanPeti(); semulaPesanan();
  }
  if (o === "edit") {
    const j = kew.jualan.find(x => x.id === id);
    editId = id; barisJual = j.item.map(i => ({ ...i })); lukisBarisJual();
    ["nama", "tel", "alamat", "tarikh", "perlu", "no", "nota"].forEach(k => { f.elements[k].value = j[k] || ""; });
    f.elements.pos.value = j.pos || ""; f.elements.diskaun.value = j.diskaun || ""; f.elements.deposit.value = j.deposit || ""; f.elements.status.value = j.status || "selesai"; f.elements.bayar.checked = j.bayar !== false;
    $("#tajukOrder").textContent = t("Edit pesanan", "Edit order");
    f.scrollIntoView();
  }
});
document.addEventListener("input", e => { if (e.target.id === "cariPesanan") { cariPesanan = e.target.value.trim(); lukisSenarai(); } });
document.addEventListener("submit", e => {
  const f = e.target;
  if (f.id !== "kewJual" || !dibuka()) return;
  if (!ambilBaris(f)) return;
  const v = n => f.elements[n].value.trim(), pos = v("pos") === "" ? 0 : nombor(v("pos")), diskaun = v("diskaun") === "" ? 0 : nombor(v("diskaun"));
  let no = v("no").toUpperCase();
  if (!v("nama") || !v("tarikh") || !barisJual.length) return alert(t("Isi nama, tarikh order dan sekurang-kurangnya satu item.", "Enter a name, order date and at least one item."));
  if (!(pos >= 0)) return alert(t("Caj pos mesti nombor.", "Shipping must be a number."));
  const deposit = v("deposit") === "" ? 0 : nombor(v("deposit"));
  if (!(diskaun >= 0 && diskaun <= barisJual.reduce((s, i) => s + i.harga * i.qty, 0))) return alert(t("Diskaun mesti nombor dan tidak melebihi jumlah item.", "Discount must be a number no larger than the item total."));
  if (!(deposit >= 0)) return alert(t("Deposit mesti nombor.", "Deposit must be a number."));
  if (no && kew.jualan.some(j => j.no === no && j.id !== editId) && !confirm(t("No. pesanan ini sudah direkod. Simpan juga?", "This order number is already recorded. Save anyway?"))) return;
  if (!no && !editId) no = "FAPG" + String(1 + Math.max(0, ...kew.jualan.map(j => +(/^FAPG(\d+)$/.exec(j.no || "") || [0, 0])[1]))).padStart(5, "0");
  const rekod = { id: editId || idBaru(), nama: v("nama"), tel: v("tel"), alamat: v("alamat"), tarikh: v("tarikh"), perlu: v("perlu"), no, pos, status: v("status"), bayar: f.elements.bayar.checked, nota: v("nota"), deposit, diskaun, item: barisJual, u: Date.now() };
  kew.jualan = [...kew.jualan.filter(j => j.id !== rekod.id), rekod];
  kewBulan = rekod.tarikh.slice(0, 7); simpanPeti(); semulaPesanan();
  alert(t("Pesanan disimpan.", "Order saved."));
});
