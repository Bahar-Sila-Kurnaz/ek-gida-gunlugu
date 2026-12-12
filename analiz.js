import { BESINLER, KURALLAR, ALERJENLI } from "./veri.js";

const EKLER = new Set(["", "ı", "i", "u", "ü", "sı", "si", "su", "sü", "lı", "li", "lu", "lü", "yı", "yi", "ya", "ye", "a", "e", "lar", "ler", "ları", "leri"]);
const ATLA = new Set(("ve ile az bir yarım çeyrek biraz tane adet yemek tatlı çay kaşık kaşığı bardak bardağı su gr g gram ml püre püresi çorba çorbası ezme ezmesi lapa lapası " +
  "haşlanmış pişmiş buharda rendelenmiş ezilmiş doğranmış yapacağım karışık salatası yemeği pilavı").split(" "));
const kucuk = (s) => s.toLocaleLowerCase("tr");
const parcala = (s) => kucuk(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const uyar = (kelime, kok) => kelime.startsWith(kok) && EKLER.has(kelime.slice(kok.length));

// Uzun ifadeler önce eşleşir: "anne sütü" içindeki "süt" ayrıca sayılmaz.
const SOZLUK = [
  ...BESINLER.filter((b) => b.ad !== "su").flatMap((b) => [b.ad, ...b.es].map((t) => ({ t, besin: b }))),
  ...KURALLAR.flatMap((k) => k.terimler.map((t) => ({ t }))),
].map((x) => ({ ...x, k: parcala(x.t) })).sort((a, b) => b.k.length - a.k.length || b.t.length - a.t.length);

function eslestir(satir) {
  const k = parcala(satir), kullanilan = k.map(() => false), bulunan = [];
  for (const s of SOZLUK) {
    for (let i = 0; i + s.k.length <= k.length; i += 1) {
      const tutar = s.k.every((kok, j) => !kullanilan[i + j] &&
        (j === s.k.length - 1 ? uyar(k[i + j], kok) || (kok.endsWith("ü") && k[i + j] === kok) : k[i + j] === kok));
      if (!tutar) continue;
      s.k.forEach((_, j) => { kullanilan[i + j] = true; });
      bulunan.push(s);
    }
  }
  const taninmayan = k.filter((x, i) => !kullanilan[i] && !ATLA.has(x) && !/^\d/.test(x));
  return { bulunan, taninmayan };
}

export function besinBul(ad) {
  return eslestir(ad).bulunan.find((s) => s.besin)?.besin || null;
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
  const uyarilar = [], malzeme = {}, taninmayan = [], miktarsiz = [];
  for (const satir of metin.split(/[,\n;+]+/).map((s) => s.trim()).filter(Boolean)) {
    const e = eslestir(satir);
    taninmayan.push(...e.taninmayan);
    const gram = satir.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|gram|ml)(?![\p{L}])/iu);
    for (const s of e.bulunan) {
      for (const k of KURALLAR) {
        if (ay >= k.alt && ay < k.ust && k.terimler.includes(s.t)) uyarilar.push({ durum: k.durum, baslik: `${k.ad} (${s.t})`, neden: k.neden });
      }
      const alerjen = s.besin?.alerjen || ALERJENLI[s.t];
      const ad = s.besin?.ad || s.t;
      if (alerjiler.includes(ad)) uyarilar.push({ durum: "yasak", baslik: `${ad}: alerji kaydı var`, neden: "Daha önce alerji tepkisi not ettiniz." });
      else if (alerjen) uyarilar.push({ durum: "bilgi", baslik: `${ad}: alerjen (${alerjen})`, neden: "İlk kez veriyorsanız az miktarda, tek başına ve gündüz deneyin." });
      if (s.besin && s.besin.ad !== "su") {
        if (!gram) miktarsiz.push(s.besin.ad);
        malzeme[s.besin.ad] = (malzeme[s.besin.ad] || 0) + (gram ? Number(gram[1].replace(",", ".")) : 30);
      }
    }
  }
  if (ay < 6) uyarilar.unshift({ durum: "yasak", baslik: "Ek gıda dönemi başlamadı", neden: "6. aydan önce ek gıda için doktorunuza danışın." });
  const tekil = [...new Map(uyarilar.map((u) => [u.baslik, u])).values()];
  let sonuc = "uygun";
  if (tekil.some((u) => u.durum === "yasak")) sonuc = "uygun-degil";
  else if (taninmayan.length || !Object.keys(malzeme).length) sonuc = "belirsiz";
  else if (tekil.some((u) => u.durum === "dikkat")) sonuc = "dikkat";
  return { sonuc, uyarilar: tekil, taninmayan, miktarsiz, malzeme, makro: makro(malzeme) };
}

// Elde bulunanlara göre tarifleri sıralar. Su, zeytinyağı eksik sayılmaz.
export function tarifOner(tarifler, metin, ay) {
  const elde = new Set(metin.split(/[,\n;]+/).flatMap((s) => eslestir(s).bulunan.map((x) => x.besin?.ad)).filter(Boolean));
  return tarifler.filter((t) => t.ay <= ay).map((t) => {
    const ana = Object.keys(t.malzeme).filter((m) => m !== "su" && m !== "zeytinyağı");
    const eksik = ana.filter((m) => !elde.has(m));
    return { tarif: t, eksik, var: ana.length - eksik.length };
  }).filter((x) => x.var > 0).sort((a, b) => a.eksik.length - b.eksik.length || b.var - a.var);
}
