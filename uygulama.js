import { yas, evre } from "./yas.js";
import { TARIFLER, BESINLER } from "./veri.js";
import { analizEt, tarifOner, makro, sevme } from "./analiz.js";

const $ = (s) => document.querySelector(s);
const ANAHTAR = "ek-gida-v1";
const bos = () => ({ profil: null, gunluk: [], puanlar: {} });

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

  $("#sutNot").textContent = `Anne sütü tahmindir. Bu yaşta emzirme başına ${e.sutMl} ml sayılır.`;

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

function sevmeYazi(malzeme) {
  const s = sevme(malzeme, veri.puanlar);
  return el("p", s.puanli ? `❤️ Tahmini sevme: %${s.yuzde}` : "❤️ Henüz puan yok (Sevdikleri bölümünden işaretleyin)", "sevme");
}

function tarifKart({ tarif, eksik }) {
  const carpan = evre(ayNo()).carpan;
  const a = analizEt(Object.keys(tarif.malzeme).join(", "), ayNo());
  if (a.sonuc === "uygun-degil") return null;
  const m = makro(tarif.malzeme, carpan);
  const liste = el("ul");
  liste.append(...Object.entries(tarif.malzeme).map(([ad, g]) => el("li", `${ad}: ${Math.round(g * carpan)} g`)));
  const kart = kutu("kart", el("h2", tarif.ad), el("p", `${tarif.ay}+ ay · ${tarif.kivam}`, "not"), sevmeYazi(tarif.malzeme), liste, el("p", tarif.yapilis), el("p", makroYazi(m), "makroYazi"));
  if (eksik) kart.append(el("p", eksik.length ? `Eksik: ${eksik.join(", ")}` : "Tüm ana malzemeler elinizde ✓", "not"));
  for (const u of a.uyarilar) kart.append(el("p", `${u.baslik}. ${u.neden}`, "not"));
  kart.append(dugme("Bunu yedirdim", () => { ogunEkle(tarif.ad, m); alert("Bugünün kayıtlarına eklendi. Porsiyonun tamamını yemediyse hesap fazla görünür."); }));
  return kart;
}

function tarifCiz() {
  const ay = ayNo(), metin = $("#eldeki").value.trim(), kivam = $("#kivam").value;
  const yuzde = (x) => sevme(x.tarif.malzeme, veri.puanlar).yuzde;
  const liste = (metin ? tarifOner(TARIFLER, metin, ay, veri.puanlar) : TARIFLER.filter((t) => t.ay <= ay).map((tarif) => ({ tarif })).sort((a, b) => yuzde(b) - yuzde(a)))
    .filter((x) => !kivam || x.tarif.kivam === kivam);
  const kartlar = liste.map(tarifKart).filter(Boolean);
  $("#tarifler").replaceChildren(...kartlar);
  if (!kartlar.length) $("#tarifler").append(el("p", ay < 6 ? "Tarifler 6. aydan itibaren gösterilir." : "Uygun tarif bulunamadı.", "kart"));
}

$("#analizForm").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const a = analizEt($("#analizMetin").value, ayNo());
  const baslik = { "uygun": "✅ Yaşına uygun görünüyor", "dikkat": "⚠️ Dikkatle verilebilir", "uygun-degil": "⛔ Uygun değil", "belirsiz": "❔ Karar veremiyorum" }[a.sonuc];
  const kart = kutu(`kart sonuc ${a.sonuc}`, el("h2", baslik));
  if (a.anlasilan.length) {
    const liste = el("ul");
    liste.append(...a.anlasilan.map((x) => el("li", x.duzeltme ? `Yazım düzeltmesi: ${x.duzeltme}` : `${x.ad}: ${sayi(x.miktar)} ${x.birim} (≈ ${sayi(x.gram)} g)`)));
    kart.append(el("b", "Anladıklarım"), liste);
  }
  for (const u of a.uyarilar) kart.append(el("p", `${u.baslik}: ${u.neden}`, u.durum));
  if (a.taninmayan.length) kart.append(el("p", `Tanımadığım kelimeler: ${a.taninmayan.join(", ")}. Bunları doktorunuza ya da güvenilir bir kaynağa sorun.`));
  if (Object.keys(a.malzeme).length) {
    kart.append(el("p", makroYazi(a.makro), "makroYazi"));
    kart.append(el("p", "Gramlar ve besin değerleri yaklaşıktır.", "not"), sevmeYazi(a.malzeme));
    if (a.sonuc === "uygun" || a.sonuc === "dikkat") kart.append(dugme("Bunu yedirdim", () => { ogunEkle($("#analizMetin").value.slice(0, 60), a.makro); alert("Kayıtlara eklendi."); }));
  }
  $("#analizSonuc").replaceChildren(kart);
});

$("#emzirmeForm").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const ml = evre(ayNo()).sutMl;
  veri.gunluk.push({ gun: gunAnahtari(), saat: new Date().toTimeString().slice(0, 5), tur: "sut",
    ad: `Emzirme (tahmini ${ml} ml)`, makro: makro({ "anne sütü": ml }) });
  kaydet();
  ciz();
});

$("#profilForm").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const f = olay.target;
  const dogum = `${f.yil.value}-${f.ay.value.padStart(2, "0")}-${f.gun.value.padStart(2, "0")}`;
  const t = new Date(`${dogum}T12:00`);
  if (t.getDate() !== Number(f.gun.value)) return alert("Seçtiğiniz ayda böyle bir gün yok.");
  if (dogum > gunAnahtari()) return alert("Doğum tarihi gelecekte olamaz.");
  veri.profil = { ad: f.ad.value.trim(), dogum };
  kaydet();
  ciz();
  git("ozet");
});

// Verilmesi uygun olmayanlar puanlama listesine alınmaz.
function sevgiCiz() {
  const aranan = $("#sevgiAra").value.trim().toLocaleLowerCase("tr");
  const liste = BESINLER.filter((b) => !["su", "anne sütü", "mama"].includes(b.ad) && b.ad.includes(aranan)
    && analizEt(b.ad, Math.max(6, ayNo())).sonuc !== "uygun-degil")
    .sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  $("#sevgiListe").replaceChildren(...liste.map((b) => {
    const puanlar = kutu("puanlar", ...[1, 2, 3, 4, 5].map((n) => {
      const d = dugme(String(n), () => {
        if (veri.puanlar[b.ad] === n) delete veri.puanlar[b.ad]; else veri.puanlar[b.ad] = n;
        kaydet();
        sevgiCiz();
        tarifCiz();
      });
      d.setAttribute("aria-pressed", String(veri.puanlar[b.ad] === n));
      d.setAttribute("aria-label", `${b.ad}: ${n} puan`);
      return d;
    }));
    return kutu("sevgiSatir", el("span", b.ad), puanlar);
  }));
  if (!liste.length) $("#sevgiListe").append(el("p", "Bu adla bir besin bulunamadı."));
}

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
  const [yil, ay, gun] = veri.profil.dogum.split("-").map(Number);
  Object.entries({ gun, ay, yil }).forEach(([ad, deger]) => { $("#profilForm")[ad].value = deger; });
  ozetCiz();
  tarifCiz();
  sevgiCiz();
}

for (const k of [...new Set(TARIFLER.map((t) => t.kivam))]) $("#kivam").append(el("option", k));
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
function secenekler(ad, liste) {
  $("#profilForm")[ad].append(...[["", "Seçin"], ...liste].map(([deger, yazi]) => {
    const o = el("option", yazi);
    o.value = deger;
    return o;
  }));
}
secenekler("gun", Array.from({ length: 31 }, (_, i) => [i + 1, String(i + 1)]));
secenekler("ay", AYLAR.map((a, i) => [i + 1, a]));
secenekler("yil", Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((y) => [y, String(y)]));
$("#eldeki").addEventListener("input", tarifCiz);
$("#sevgiAra").addEventListener("input", sevgiCiz);
$("#kivam").addEventListener("change", tarifCiz);
document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => git(b.dataset.sayfa)));
document.addEventListener("visibilitychange", () => { if (!document.hidden) ciz(); });
// Sayfa açıkken gece yarısı geçilirse yeni güne geç.
let sonGun = gunAnahtari();
setInterval(() => {
  if (gunAnahtari() === sonGun) return;
  sonGun = gunAnahtari();
  ciz();
}, 30000);
ciz();
git("ozet");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
