// Yaş hesabı ve yaşa göre beslenme kuralları. Kaynaklar README'de.
export function yas(dogum, bugun = new Date()) {
  const [y, a, g] = dogum.split("-").map(Number);
  const gunAy = (ay) => { // doğumdan "ay" ay sonrası (kısa aylarda ayın son günü)
    const son = new Date(y, a - 1 + ay + 1, 0).getDate();
    return new Date(y, a - 1 + ay, Math.min(g, son));
  };
  const b = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate());
  let ay = (b.getFullYear() - y) * 12 + b.getMonth() - (a - 1);
  if (gunAy(ay) > b) ay -= 1;
  return { ay, gun: Math.round((b - gunAy(ay)) / 86400000) };
}

// hedef: günlük toplam (anne sütü dahil), genel başvuru değerleri, yaklaşık.
const EVRELER = [
  { alt: 0, ad: "Yalnızca süt dönemi", kivam: "Ek gıda henüz önerilmez", ogun: "-", porsiyon: "-", carpan: 1, sutMl: 120, hedef: null,
    ipucu: "İlk 6 ay anne sütü yeterlidir. Erken başlamak için doktorunuza danışın." },
  { alt: 6, ad: "6-8 ay", kivam: "Koyu püre ve çatalla ezilmiş", ogun: "Günde 2-3 öğün", porsiyon: "2-3 yemek kaşığından başlayıp yarım su bardağına (125 ml) doğru", carpan: 1, sutMl: 100,
    hedef: { protein: 11, yag: 30, karb: 95 }, ipucu: "8. aydan sonra yumuşak parmak gıdalar denenebilir. Her zaman gözetim altında, dik oturarak." },
  { alt: 9, ad: "9-11 ay", kivam: "İnce doğranmış, ezilmiş ve parmak gıda", ogun: "Günde 3-4 öğün, iştaha göre 1-2 ara öğün", porsiyon: "Yaklaşık yarım su bardağı (125 ml)", carpan: 1.25, sutMl: 90,
    hedef: { protein: 11, yag: 30, karb: 95 }, ipucu: "Püreyi azaltıp pütürlü kıvama geçin." },
  { alt: 12, ad: "12-23 ay", kivam: "Aile yemekleri (doğranmış)", ogun: "Günde 3-4 öğün ve 1-2 ara öğün", porsiyon: "Üç çeyrek ile 1 su bardağı (190-250 ml)", carpan: 1.7, sutMl: 80,
    hedef: { protein: 13, yag: 35, karb: 130 }, ipucu: "Tuz ve şekerden uzak durmaya devam edin." },
  { alt: 24, ad: "2 yaş ve üzeri", kivam: "Aile yemekleri", ogun: "Günde 3 ana, 2 ara öğün", porsiyon: "İştahına göre küçük tabak", carpan: 2, sutMl: 80,
    hedef: { protein: 13, yag: 35, karb: 130 }, ipucu: "Boğulma riski olan besinlerde dikkat sürer." },
];
export const evre = (ay) => [...EVRELER].reverse().find((e) => ay >= e.alt) || EVRELER[0];
