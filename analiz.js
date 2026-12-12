import { BESINLER, KURALLAR, ALERJENLI } from "./veri.js";

// Türkçe karakter kullanılmasa da tanınsın: "yogurt" = "yoğurt".
const HARF = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
const sade = (s) => s.toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (h) => HARF[h]);
const parcala = (s) => sade(s).replace(/(\d)\s*\/\s*(\d)/g, (_, a, b) => String(a / b)).replace(/(\d),(\d)/g, "$1.$2")
  .replace(/½/g, " 0.5 ").replace(/¼/g, " 0.25 ").replace(/(\d)([a-z])/g, "$1 $2").split(/[^a-z0-9.]+/)
  .map((k) => k.replace(/^\.+|\.+$/g, "")).filter(Boolean);
const kume = (s) => new Set(s.split(" ").map(sade));

const EKLER = kume("ı i u ü sı si su sü lı li lu lü yı yi yu ya ye a e lar ler ları leri n ın in un ün nı ni");
const YUMUSAMA = { k: "g", t: "d", p: "b" };
function uyar(kelime, kok) {
  if (kelime === kok) return true;
  if (kelime.startsWith(kok) && EKLER.has(kelime.slice(kok.length))) return true;
  const y = YUMUSAMA[kok.at(-1)]; // yoğurt -> yoğurdu, ekmek -> ekmeği
  if (!y) return false;
  const govde = kok.slice(0, -1) + y;
  return kelime.startsWith(govde) && /^[aeiu]/.test(kelime.slice(govde.length)) && EKLER.has(kelime.slice(govde.length));
}

const ATLA = kume("ve ile bir de da icin gibi olan adet tane yemek pure puresi puresinden corba corbasi ezme ezmesi lapa lapasi salata salatasi " +
  "tozu halinde haslanmis haslama pismis pisirilmis buharda firinda rendelenmis rende ezilmis dogranmis dilimlenmis soyulmus yikanmis ogutulmus toz " +
  "taze olgun kuru orta boy sade sulu tuzsuz sekersiz yagsiz yagli tam butun organik ev yapimi yapimi ici yapacagim yapacagiz karisik karisimi yemegi mevsim");
const SAYILAR = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yarim: 0.5, ceyrek: 0.25 };
const BOYUT = { kucuk: 0.7, minik: 0.5, buyuk: 1.3, az: 0.5, biraz: 0.5 };
// [kalıp, gram (null: besinin kendi "1 tane" ağırlığı), ad]
const BIRIMLER = [
  [["yemek", "kasi"], 15, "yemek kaşığı"], [["tatli", "kasi"], 10, "tatlı kaşığı"], [["cay", "kasi"], 5, "çay kaşığı"],
  [["su", "bardag"], 200, "su bardağı"], [["cay", "bardag"], 100, "çay bardağı"], [["kahve", "fincan"], 60, "fincan"],
  [["kasik"], 15, "yemek kaşığı"], [["kasig"], 15, "yemek kaşığı"], [["bardak"], 200, "bardak"], [["bardag"], 200, "bardak"],
  [["fincan"], 60, "fincan"], [["kase"], 150, "kase"], [["avuc"], 30, "avuç"], [["avucu"], 30, "avuç"], [["tutam"], 0.5, "tutam"],
  [["kilo"], 1000, "kg"], [["kg"], 1000, "kg"], [["gram"], 1, "g"], [["gr"], 1, "g"], [["g"], 1, "g"],
  [["ml"], 1, "ml"], [["cc"], 1, "ml"], [["litre"], 1000, "litre"], [["lt"], 1000, "litre"],
  [["porsiyon"], null, "porsiyon"], [["dilim"], null, "dilim"], [["parca"], null, "parça"], [["dal"], null, "dal"],
  [["yaprak"], null, "yaprak"], [["dis"], null, "diş"], [["adet"], null, "tane"], [["tane"], null, "tane"],
];

// Uzun ifadeler önce eşleşir: "anne sütü" içindeki "süt" ayrıca sayılmaz.
const terimler = new Map();
for (const b of BESINLER) for (const t of [b.ad, ...b.es]) if (b.ad !== "su") terimler.set(sade(t), { t, besin: b });
for (const k of KURALLAR) for (const t of k.terimler) if (!terimler.has(sade(t))) terimler.set(sade(t), { t });
const SOZLUK = [...terimler].map(([anahtar, x]) => ({ ...x, anahtar, k: parcala(x.t) }))
  .sort((a, b) => b.k.length - a.k.length || b.anahtar.length - a.anahtar.length);

// Tek harflik yazım hatası mı?
function yakin(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

// Besinin hemen yanında "toz" ya da "ezme" yazıyorsa boğulma uyarısı gerekmez.
const INCE = ["toz", "tozu", "ezme", "ezmesi"];
function inceltilmis(k, s) {
  const once = k[s.sira - 1] === "halinde" ? k[s.sira - 2] : k[s.sira - 1];
  return once === "toz" || (k[s.sira - 1] === "halinde" && once === "ezme") || INCE.includes(k[s.sira + s.k.length]);
}

// Virgülle ayrılmış tek bir ifadeyi okur: miktar, birim, boyut ve besin.
export function coz(ifade) {
  const k = parcala(ifade), kullanildi = k.map(() => false), bulunan = [], duzeltme = [];
  let birim = null, miktar = null, boyut = 1;
  for (const [kalip, gram, ad] of BIRIMLER) {
    for (let i = 0; !birim && i + kalip.length <= k.length; i += 1) {
      const tutar = kalip.every((p, j) => !kullanildi[i + j] && (p.length > 2 && j === kalip.length - 1 && p !== "dis" && p !== "dal"
        ? k[i + j].startsWith(p) : k[i + j] === p));
      if (tutar) { birim = { gram, ad }; kalip.forEach((_, j) => { kullanildi[i + j] = true; }); }
    }
  }
  k.forEach((x, i) => {
    if (kullanildi[i]) return;
    const n = /^\d+(\.\d+)?$/.test(x) ? Number(x) : SAYILAR[x];
    if (x === "bucuk") miktar = (miktar ?? 0) + 0.5;
    else if (n !== undefined) miktar = (miktar ?? 0) + n;
    else if (BOYUT[x]) boyut *= BOYUT[x];
    else return;
    kullanildi[i] = true;
  });
  for (const s of SOZLUK) {
    for (let i = 0; i + s.k.length <= k.length; i += 1) {
      const tutar = s.k.every((kok, j) => !kullanildi[i + j] && (j === s.k.length - 1 ? uyar(k[i + j], kok) : k[i + j] === kok));
      if (!tutar) continue;
      s.k.forEach((_, j) => { kullanildi[i + j] = true; });
      bulunan.push({ ...s, sira: i });
    }
  }
  const taninmayan = [];
  k.forEach((x, i) => {
    if (kullanildi[i] || ATLA.has(x)) return;
    const s = x.length >= 5 && SOZLUK.find((t) => t.besin && t.k.length === 1 && t.anahtar.length >= 5 && yakin(x, t.anahtar));
    if (s) { bulunan.push({ ...s, sira: i }); duzeltme.push(`"${x}" → ${s.t}`); } else taninmayan.push(x);
  });
  bulunan.sort((a, b) => a.sira - b.sira);
  return { k, bulunan, taninmayan, duzeltme, birim, miktar, boyut };
}

const bolumle = (metin) => metin.split(/[\n;+]|,(?!\d)|(?<!\d),/).map((s) => s.trim()).filter(Boolean);
const yuvarla = (n) => Math.round(n * 10) / 10;

export function besinBul(ad) {
  return coz(ad).bulunan.find((s) => s.besin)?.besin || null;
}

export function makro(malzeme, carpan = 1) {
  const t = { protein: 0, yag: 0, karb: 0 };
  for (const [ad, gram] of Object.entries(malzeme)) {
    const b = BESINLER.find((x) => x.ad === ad);
    if (!b) continue;
    t.protein += (b.p * gram * carpan) / 100;
    t.yag += (b.y * gram * carpan) / 100;
    t.karb += (b.k * gram * carpan) / 100;
  }
  return t;
}

// Serbest metni inceler. Tanınmayan bir şey varsa sonuç asla "uygun" olmaz.
export function analizEt(metin, ay, alerjiler = []) {
  const uyarilar = [], malzeme = {}, taninmayan = [], anlasilan = [];
  for (const ifade of bolumle(metin)) {
    const e = coz(ifade);
    // Uyarıda kelime yazıldığı gibi (Türkçe harfleriyle) gösterilir.
    const asil = ifade.toLocaleLowerCase("tr").split(/[^a-zçğıöşüâîû]+/);
    taninmayan.push(...e.taninmayan.map((t) => asil.find((a) => sade(a) === t) || t));
    e.bulunan.forEach((s, sira) => {
      const adlar = [s.anahtar, sade(s.besin?.ad || "")];
      for (const k of KURALLAR) {
        if (k.ad === "Boğulma riski" && inceltilmis(e.k, s)) continue;
        if (ay >= k.alt && ay < k.ust && k.terimler.some((t) => adlar.includes(sade(t)))) uyarilar.push({ durum: k.durum, baslik: `${k.ad} (${s.t})`, neden: k.neden });
      }
      const alerjen = s.besin?.alerjen || ALERJENLI[s.t];
      const ad = s.besin?.ad || s.t;
      if (alerjiler.includes(ad)) uyarilar.push({ durum: "yasak", baslik: `${ad}: alerji kaydı var`, neden: "Daha önce alerji tepkisi not edildi." });
      else if (alerjen) uyarilar.push({ durum: "bilgi", baslik: `${ad}: alerjen (${alerjen})`, neden: "İlk kez veriyorsanız az miktarda, tek başına ve gündüz deneyin." });
      if (!s.besin) return;
      // Miktar ilk besine aittir; yazılmamışsa her besin 1 tane sayılır.
      const miktar = sira === 0 ? e.miktar ?? 1 : 1, birim = sira === 0 ? e.birim : null;
      const gram = yuvarla(miktar * (birim?.gram ?? s.besin.tane * e.boyut));
      anlasilan.push({ ad, miktar, birim: birim?.ad || s.besin.birim, gram });
      malzeme[ad] = yuvarla((malzeme[ad] || 0) + gram);
    });
    for (const d of e.duzeltme) anlasilan.push({ duzeltme: d });
  }
  if (ay < 6) uyarilar.unshift({ durum: "yasak", baslik: "Ek gıda dönemi başlamadı", neden: "6. aydan önce ek gıda için doktorunuza danışın." });
  const tekil = [...new Map(uyarilar.map((u) => [u.baslik, u])).values()];
  let sonuc = "uygun";
  if (tekil.some((u) => u.durum === "yasak")) sonuc = "uygun-degil";
  else if (taninmayan.length || !Object.keys(malzeme).length) sonuc = "belirsiz";
  else if (tekil.some((u) => u.durum === "dikkat")) sonuc = "dikkat";
  return { sonuc, uyarilar: tekil, taninmayan, anlasilan, malzeme, makro: makro(malzeme) };
}

// Annenin 1-5 puanlarına göre tahmini beğenme yüzdesi. Puansız besin ortada (3) sayılır.
export function sevme(malzeme, puanlar = {}) {
  const adlar = Object.keys(malzeme).filter((m) => m !== "su" && (puanlar[m] || !/yağı$/.test(m)));
  const puanli = adlar.filter((m) => puanlar[m]).length;
  if (!puanli) return { yuzde: 50, puanli: 0 };
  const ort = adlar.reduce((t, m) => t + (puanlar[m] || 3), 0) / adlar.length;
  return { yuzde: Math.round(((ort - 1) / 4) * 100), puanli };
}

// Elde bulunanlara göre tarifler. Su, zeytinyağı eksik sayılmaz.
export function tarifOner(tarifler, metin, ay, puanlar = {}) {
  const elde = new Set(bolumle(metin).flatMap((s) => coz(s).bulunan.map((x) => x.besin?.ad)).filter(Boolean));
  return tarifler.filter((t) => t.ay <= ay).map((t) => {
    const ana = Object.keys(t.malzeme).filter((m) => m !== "su" && m !== "zeytinyağı");
    const eksik = ana.filter((m) => !elde.has(m));
    return { tarif: t, eksik, var: ana.length - eksik.length };
  }).filter((x) => x.var > 0)
    .sort((a, b) => a.eksik.length - b.eksik.length || sevme(b.tarif.malzeme, puanlar).yuzde - sevme(a.tarif.malzeme, puanlar).yuzde || b.var - a.var);
}
