import { yas, evre } from "./yas.js";
import { BESINLER, TARIFLER } from "./veri.js";
import { analizEt, tarifOner, makro } from "./analiz.js";

const $ = (s) => document.querySelector(s);
const ANAHTAR = "ek-gida-v1";
const bos = () => ({ profil: null, gunluk: [], denemeler: [] });

function oku() {
  try { return { ...bos(), ...JSON.parse(localStorage.getItem(ANAHTAR)) }; } catch { return bos(); }
}
let veri = oku();
function kaydet() {
  try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); }
  catch { alert("Kayıt yapılamadı. Gizli sekmede olabilirsiniz."); }
}

// Kullanıcı metni hiçbir zaman HTML olarak yorumlanmaz.
function el(etiket, metin = "", sinif = "") {
  const e = document.createElement(etiket);
  e.textContent = metin;
  if (sinif) e.className = sinif;
  return e;
}
const kutu = (sinif, ...cocuklar) => { const d = el("div", "", sinif); d.append(...cocuklar); return d; };
function dugme(metin, tikla) {
  const b = el("button", metin);
  b.type = "button";
  b.addEventListener("click", tikla);
  return b;
}
const sayi = (n) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
const gunAnahtari = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
const ayNo = () => (veri.profil ? yas(veri.profil.dogum).ay : 0);
const alerjiler = () => veri.denemeler.filter((d) => d.tepki === "alerji").map((d) => d.besin);
const makroYazi = (m) => `Protein ${sayi(m.protein)} g · Yağ ${sayi(m.yag)} g · Karbonhidrat ${sayi(m.karb)} g`;

function ogunEkle(ad, m) {
  veri.gunluk.push({ gun: gunAnahtari(), saat: new Date().toTimeString().slice(0, 5), tur: "ogun", ad, makro: m });
  kaydet();
  ciz();
}

function ozetCiz() {
  const e = evre(ayNo()), bugun = veri.gunluk.filter((k) => k.gun === gunAnahtari());
  $("#evreKart").replaceChildren(el("h2", `${e.ad} rehberi`), ...[
    ["Kıvam", e.kivam], ["Öğün", e.ogun], ["Porsiyon", e.porsiyon], ["İpucu", e.ipucu],
  ].map(([a, b]) => kutu("satir", el("b", a), el("span", b))));

  const sut = { protein: 0, yag: 0, karb: 0 }, ek = { protein: 0, yag: 0, karb: 0 };
  for (const k of bugun) for (const a of Object.keys(sut)) (k.tur === "sut" ? sut : ek)[a] += k.makro[a];
  $("#makrolar").replaceChildren(...[["protein", "Protein"], ["yag", "Yağ"], ["karb", "Karbonhidrat"]].map(([a, ad]) => {
    const hedef = e.hedef?.[a], cubuk = kutu("cubuk", el("i", "", "sut"), el("i", "", "ek"));
    if (hedef) {
      const s = Math.min(100, (sut[a] / hedef) * 100);
      cubuk.children[0].style.width = `${s}%`;
      cubuk.children[1].style.width = `${Math.min(100 - s, (ek[a] / hedef) * 100)}%`;
    }
    return kutu("makro", kutu("satir", el("b", ad), el("span", `${sayi(sut[a] + ek[a])}${hedef ? ` / ~${hedef}` : ""} g`)), cubuk,
      el("small", `Anne sütü ${sayi(sut[a])} g · Ek gıda ${sayi(ek[a])} g`));
  }));

  const emzirme = bugun.filter((k) => k.tur === "sut").length;
  $("#gunluk").replaceChildren(el("li", `${emzirme} emzirme, ${bugun.length - emzirme} öğün`), ...bugun.map((k) => {
    const li = el("li", `${k.saat} · ${k.ad}`);
    li.append(dugme("Sil", () => { veri.gunluk.splice(veri.gunluk.indexOf(k), 1); kaydet(); ciz(); }));
    return li;
  }));
}

function tarifKart({ tarif, eksik }) {
  const carpan = evre(ayNo()).carpan;
  const a = analizEt(Object.keys(tarif.malzeme).join(", "), ayNo(), alerjiler());
  if (a.sonuc === "uygun-degil") return null;
  const m = makro(tarif.malzeme, carpan);
  const liste = el("ul");
  liste.append(...Object.entries(tarif.malzeme).map(([ad, g]) => el("li", `${ad}: ${Math.round(g * carpan)} g`)));
  const kart = kutu("kart", el("h2", tarif.ad), el("p", `${tarif.ay}+ ay · ${tarif.kivam}`, "not"), liste, el("p", tarif.yapilis), el("p", makroYazi(m), "makroYazi"));
  if (eksik) kart.append(el("p", eksik.length ? `Eksik: ${eksik.join(", ")}` : "Tüm ana malzemeler elinizde ✓", "not"));
  for (const u of a.uyarilar) kart.append(el("p", `${u.baslik}. ${u.neden}`, "not"));
  kart.append(dugme("Bunu yedirdim", () => { ogunEkle(tarif.ad, m); alert("Bugünün kayıtlarına eklendi. Porsiyonun tamamını yemediyse hesap fazla görünür."); }));
  return kart;
}

function tarifCiz() {
  const ay = ayNo(), metin = $("#eldeki").value.trim(), kivam = $("#kivam").value;
  const liste = (metin ? tarifOner(TARIFLER, metin, ay) : TARIFLER.filter((t) => t.ay <= ay).map((tarif) => ({ tarif })))
    .filter((x) => !kivam || x.tarif.kivam === kivam);
  const kartlar = liste.map(tarifKart).filter(Boolean);
  $("#tarifler").replaceChildren(...kartlar);
  if (!kartlar.length) $("#tarifler").append(el("p", ay < 6 ? "Tarifler 6. aydan itibaren gösterilir." : "Uygun tarif bulunamadı.", "kart"));
}

$("#analizForm").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const a = analizEt($("#analizMetin").value, ayNo(), alerjiler());
  const baslik = { "uygun": "✅ Yaşına uygun görünüyor", "dikkat": "⚠️ Dikkatle verilebilir", "uygun-degil": "⛔ Uygun değil", "belirsiz": "❔ Karar veremiyorum" }[a.sonuc];
  const kart = kutu(`kart sonuc ${a.sonuc}`, el("h2", baslik));
  for (const u of a.uyarilar) kart.append(el("p", `${u.baslik}: ${u.neden}`, u.durum));
  if (a.taninmayan.length) kart.append(el("p", `Tanımadığım kelimeler: ${a.taninmayan.join(", ")}. Bunları doktorunuza ya da güvenilir bir kaynağa sorun.`));
  if (Object.keys(a.malzeme).length) {
    kart.append(el("p", makroYazi(a.makro), "makroYazi"));
    if (a.miktarsiz.length) kart.append(el("p", `Miktar yazmadığınız için 30 g varsaydım: ${a.miktarsiz.join(", ")}`, "not"));
    if (a.sonuc === "uygun" || a.sonuc === "dikkat") kart.append(dugme("Bunu yedirdim", () => { ogunEkle($("#analizMetin").value.slice(0, 60), a.makro); alert("Kayıtlara eklendi."); }));
  }
  $("#analizSonuc").replaceChildren(kart);
});

function denemeCiz() {
  const bugun = new Date(`${gunAnahtari()}T12:00`);
  $("#denemeler").replaceChildren(...[...veri.denemeler].reverse().map((d) => {
    const gecen = Math.round((bugun - new Date(`${d.tarih}T12:00`)) / 86400000) + 1;
    const durum = gecen > d.sure ? `${d.sure} günlük takip tamamlandı` : gecen < 1 ? "Henüz başlamadı" : `${d.sure} günün ${gecen}. günü`;
    const secim = el("select"), not = el("input");
    for (const [v, y] of [["", "Tepki seçin"], ["sevdi", "😋 Sevdi"], ["sevmedi", "😕 Sevmedi"], ["alerji", "🚨 Alerji belirtisi"]]) {
      const o = el("option", y); o.value = v; secim.append(o);
    }
    secim.value = d.tepki || "";
    secim.setAttribute("aria-label", `${d.besin} tepkisi`);
    secim.addEventListener("change", () => { d.tepki = secim.value; kaydet(); ciz(); });
    not.value = d.not || "";
    not.placeholder = "Not (döküntü, gaz, kabızlık...)";
    not.addEventListener("change", () => { d.not = not.value; kaydet(); });
    const kart = kutu("kart", el("h2", d.besin), el("p", `${d.tarih.split("-").reverse().join(".")} · ${durum}`), secim, not,
      dugme("Kaydı sil", () => { if (confirm(`${d.besin} kaydı silinsin mi?`)) { veri.denemeler.splice(veri.denemeler.indexOf(d), 1); kaydet(); ciz(); } }));
    if (d.tepki === "alerji") kart.append(el("p", "Bu besini vermeyi bırakın ve çocuk doktorunuza danışın.", "yasak"));
    return kart;
  }));
}

$("#denemeForm").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const f = olay.target, besin = f.besin.value;
  const aktif = veri.denemeler.find((d) => (new Date(`${f.tarih.value}T12:00`) - new Date(`${d.tarih}T12:00`)) / 86400000 < d.sure && d.tarih <= f.tarih.value);
  if (aktif && !confirm(`${aktif.besin} takibi henüz bitmedi. Yine de ${besin} eklensin mi?`)) return;
  if (alerjiler().includes(besin) && !confirm("Bu besinde alerji kaydı var. Doktorunuza danışmadan vermeyin. Yine de eklensin mi?")) return;
  veri.denemeler.push({ besin, tarih: f.tarih.value, sure: Number(f.sure.value), tepki: "", not: "" });
  kaydet();
  ciz();
});

$("#emzirmeForm").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const ml = Number(olay.target.ml.value) || evre(ayNo()).sutMl;
  veri.gunluk.push({ gun: gunAnahtari(), saat: new Date().toTimeString().slice(0, 5), tur: "sut",
    ad: `Emzirme (${olay.target.ml.value ? "" : "tahmini "}${ml} ml)`, makro: makro({ "anne sütü": ml }) });
  olay.target.reset();
  kaydet();
  ciz();
});

$("#profilForm").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const f = olay.target;
  if (f.dogum.value > gunAnahtari()) return alert("Doğum tarihi gelecekte olamaz.");
  veri.profil = { ad: f.ad.value.trim(), dogum: f.dogum.value };
  kaydet();
  ciz();
  git("ozet");
});

$("#yedekAl").addEventListener("click", () => {
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(veri)], { type: "application/json" }));
  a.download = `ek-gida-yedek-${gunAnahtari()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});
$("#yedekYukle").addEventListener("change", async (olay) => {
  try {
    const y = JSON.parse(await olay.target.files[0].text());
    if (!y.profil?.dogum || !Array.isArray(y.gunluk) || !Array.isArray(y.denemeler)) throw new Error("biçim");
    if (!confirm("Mevcut kayıtların yerine yedek yüklensin mi?")) return;
    veri = { ...bos(), ...y };
    kaydet();
    ciz();
  } catch { alert("Bu dosya geçerli bir yedek değil."); }
  olay.target.value = "";
});

function git(sayfa) {
  if (!veri.profil) sayfa = "profilSayfa";
  document.querySelectorAll(".sayfa").forEach((s) => { s.hidden = s.id !== sayfa; });
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("secili", b.dataset.sayfa === sayfa));
  scrollTo(0, 0);
}

// Her çizimde yaş yeniden hesaplanır, böylece öneriler kendiliğinden güncellenir.
function ciz() {
  if (!veri.profil) return;
  const y = yas(veri.profil.dogum);
  $("#baslik").textContent = `${veri.profil.ad} için Ek Gıda Günlüğü`;
  $("#yasYazi").textContent = `${y.ay} ay ${y.gun} günlük`;
  $("#profilForm").ad.value = veri.profil.ad;
  $("#profilForm").dogum.value = veri.profil.dogum;
  ozetCiz();
  tarifCiz();
  denemeCiz();
}

for (const k of [...new Set(TARIFLER.map((t) => t.kivam))]) $("#kivam").append(el("option", k));
for (const b of BESINLER.filter((x) => !["su", "anne sütü"].includes(x.ad))) $("#denemeForm").besin.append(el("option", b.ad));
$("#denemeForm").tarih.value = gunAnahtari();
$("#eldeki").addEventListener("input", tarifCiz);
$("#kivam").addEventListener("change", tarifCiz);
document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => git(b.dataset.sayfa)));
document.addEventListener("visibilitychange", () => { if (!document.hidden) ciz(); });
ciz();
git("ozet");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
