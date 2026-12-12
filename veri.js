// 100 gramdaki yaklaşık protein, yağ, karbonhidrat (tipik değerler; marka ve pişirmeye göre değişir).
const B = (ad, p, y, k, alerjen = null, es = []) => ({ ad, p, y, k, alerjen, es });
export const BESINLER = [
  B("havuç", .8, .2, 8.2), B("kabak", 1.1, .4, 2.7), B("patates", 1.9, .1, 20), B("tatlı patates", 2, .2, 20.7),
  B("brokoli", 2.4, .4, 7.2), B("karnabahar", 1.8, .5, 4.1), B("ıspanak", 3, .3, 3.8), B("balkabağı", .7, .1, 4.9, null, ["bal kabağı"]),
  B("bezelye", 5.4, .2, 15.6), B("domates", .9, .2, 3.9), B("soğan", 1.1, .1, 9.3),
  B("elma", .3, .2, 13.8), B("armut", .4, .1, 15.2), B("muz", 1.1, .3, 22.8), B("avokado", 2, 14.7, 8.5),
  B("şeftali", .9, .3, 9.5), B("kayısı", 1.4, .4, 11), B("erik", .7, .3, 11.4),
  B("yoğurt", 3.5, 3.3, 4.7, "süt", ["yoğurdu", "yoğurda"]), B("lor peyniri", 11, 4, 3.4, "süt", ["lor", "tuzsuz peynir"]),
  B("yumurta", 12.6, 9.5, .7, "yumurta", ["yumurta sarısı"]),
  B("kırmızı mercimek", 24, 1.1, 63, null, ["mercimek", "mercimeği"]), B("nohut", 8.9, 2.6, 27, null, ["nohudu"]),
  B("pirinç", 6.7, .6, 79, null, ["pirinci"]), B("bulgur", 12.3, 1.3, 76, "gluten"), B("yulaf", 13, 6.5, 68, "gluten", ["yulaf ezmesi"]),
  B("irmik", 12.7, 1.1, 73, "gluten", ["irmiği"]), B("makarna", 13, 1.5, 75, "gluten"), B("tuzsuz ekmek", 9, 3, 49, "gluten", ["ekmek", "ekmeği"]),
  B("tavuk", 31, 3.6, 0, null, ["tavuk göğsü", "tavuğu"]), B("dana kıyma", 26, 15, 0, null, ["kıyma", "köfte", "dana eti", "kuzu eti"]),
  B("somon", 22, 12, 0, "balık", ["balık", "balığı"]),
  B("zeytinyağı", 0, 100, 0, null, ["zeytin yağı"]), B("tereyağı", .9, 81, .1, "süt", ["tereyağ"]),
  B("tahin", 17, 54, 21, "susam"), B("fındık ezmesi", 15, 61, 17, "ağaç yemişi"), B("fıstık ezmesi", 25, 50, 20, "yer fıstığı"),
  B("anne sütü", 1, 4, 7), B("su", 0, 0, 0),
];

// durum: "yasak" (verilmez) veya "dikkat". alt-ust: kuralın geçerli olduğu ay aralığı [alt, ust).
const K = (ad, terimler, ust, durum, neden, alt = 0) => ({ ad, terimler, alt, ust, durum, neden });
export const KURALLAR = [
  K("Bal", ["bal"], 12, "yasak", "Bebek botulizmi riski vardır."),
  K("Tuz", ["tuz", "salça", "turşu", "zeytin", "bulyon", "hazır çorba"], 12, "yasak", "1 yaşından önce tuz eklenmez, tuzlu besin verilmez."),
  K("Tuz", ["tuz", "salça", "turşu", "zeytin", "bulyon", "hazır çorba"], 24, "dikkat", "Mümkün olduğunca tuzsuz hazırlayın.", 12),
  K("İlave şeker", ["şeker", "pekmez", "reçel", "şurup"], 24, "yasak", "2 yaşından önce ilave şeker önerilmez."),
  K("İnek/keçi sütü", ["süt", "inek sütü", "keçi sütü"], 12, "yasak", "1 yaşından önce içecek olarak önerilmez. Yemekte kullanmadan önce doktorunuza danışın. Yoğurt ve tuzsuz peynir ayrıdır."),
  K("Meyve suyu", ["meyve suyu", "portakal suyu", "elma suyu"], 12, "yasak", "1 yaşından önce meyve suyu önerilmez, meyvenin kendisini verin."),
  K("Çay/kahve", ["çay", "bitki çayı", "kahve"], 24, "yasak", "Kafein ve bitki içerikleri uygun değildir."),
  K("Çikolata/gazlı içecek", ["çikolata", "kakao", "kola", "gazoz"], 24, "yasak", "Şeker ve kafein içerir."),
  K("İşlenmiş gıda", ["sucuk", "salam", "sosis", "cips", "bisküvi", "gofret"], 24, "yasak", "Yüksek tuz, şeker veya katkı içerir."),
  K("Çiğ hayvansal besin", ["çiğ yumurta", "çiğ süt", "çiğ et", "çiğ balık"], 1000, "yasak", "Enfeksiyon riski vardır."),
  K("Boğulma riski", ["fındık", "fıstık", "ceviz", "badem", "patlamış mısır"], 48, "yasak", "Bütün veya iri parça verilmez. İnce ezme ya da toz halinde kullanın."),
  K("Boğulma riski", ["üzüm", "kiraz", "vişne", "çeri domates", "çiğ havuç", "çiğ elma"], 48, "dikkat", "Çekirdeğini çıkarın, uzunlamasına kesin ya da pişirip ezin."),
];
export const ALERJENLI = { "fındık": "ağaç yemişi", "ceviz": "ağaç yemişi", "badem": "ağaç yemişi", "fıstık": "yer fıstığı", "süt": "süt" };

// Malzemeler 6-8 ay için 1 porsiyonluk gram değerleridir.
const T = (ad, ay, kivam, malzeme, yapilis) => ({ ad, ay, kivam, malzeme, yapilis });
export const TARIFLER = [
  T("Havuç püresi", 6, "püre", { "havuç": 60, "zeytinyağı": 4 }, "Havucu yumuşayana kadar buharda pişirin, ezin, yağı ekleyin."),
  T("Kabak püresi", 6, "püre", { "kabak": 70, "zeytinyağı": 4 }, "Kabağı buharda pişirip ezin, yağı ekleyin."),
  T("Balkabaklı patates", 6, "püre", { "balkabağı": 50, "patates": 40, "zeytinyağı": 4 }, "Buharda pişirip birlikte ezin."),
  T("Muzlu avokado", 6, "ezme", { "muz": 40, "avokado": 30 }, "Çatalla ezip hemen verin."),
  T("Elma armut püresi", 6, "püre", { "elma": 40, "armut": 40 }, "Doğrayıp az suyla pişirin, ezin."),
  T("Yoğurtlu muz", 6, "ezme", { "yoğurt": 60, "muz": 30 }, "Muzu ezip yoğurtla karıştırın."),
  T("Muzlu yulaf lapası", 6, "lapa", { "yulaf": 15, "muz": 30, "su": 80 }, "Yulafı suyla pişirin, ılıyınca muzu ezip ekleyin."),
  T("Tam pişmiş yumurta ezmesi", 6, "ezme", { "yumurta": 50, "zeytinyağı": 3 }, "Yumurtayı en az 10 dakika haşlayın, az suyla ezin."),
  T("Mercimek çorbası", 7, "koyu çorba", { "kırmızı mercimek": 15, "havuç": 30, "patates": 30, "zeytinyağı": 5 }, "Suyla yumuşayana kadar pişirip ezin. Tuz eklemeyin."),
  T("Sebzeli tavuk", 7, "ezme", { "tavuk": 25, "kabak": 40, "havuç": 30, "zeytinyağı": 4 }, "Tam pişirin, incecik ezin."),
  T("Kıymalı sebze", 7, "ezme", { "dana kıyma": 25, "patates": 40, "havuç": 30, "zeytinyağı": 3 }, "Kıymayı tam pişirip sebzelerle ezin."),
  T("Brokolili patates", 7, "ezme", { "brokoli": 40, "patates": 50, "zeytinyağı": 4 }, "Buharda pişirip çatalla ezin."),
  T("Somonlu patates", 8, "ezme", { "somon": 30, "patates": 60, "zeytinyağı": 3 }, "Balığı tam pişirin, kılçıkları tek tek kontrol edip ezin."),
  T("Tahinli nohut ezmesi", 8, "ezme", { "nohut": 40, "tahin": 6, "zeytinyağı": 4 }, "İyice haşlanmış nohudun kabuklarını ayıklayıp ezin."),
  T("Sebze parmakları", 8, "parmak gıda", { "havuç": 30, "brokoli": 30, "zeytinyağı": 3 }, "Parmakla ezilecek kadar yumuşak pişirin, uzun parçalar halinde verin."),
  T("Sebzeli bulgur", 9, "pütürlü", { "bulgur": 20, "kabak": 30, "domates": 20, "zeytinyağı": 5 }, "Sebzeleri doğrayıp bulgurla yumuşak pişirin."),
  T("Muzlu yulaf pankek", 9, "parmak gıda", { "yulaf": 20, "muz": 50, "yumurta": 50 }, "Karıştırıp yapışmaz tavada tam pişirin, şeritlere kesin."),
  T("Peynirli makarna", 10, "parmak gıda", { "makarna": 25, "lor peyniri": 20, "zeytinyağı": 4 }, "Makarnayı tuzsuz, yumuşak haşlayın."),
  T("Tavuklu sebzeli pilav", 12, "aile yemeği", { "pirinç": 25, "tavuk": 30, "bezelye": 20, "tereyağı": 4 }, "Tuzsuz pişirin, bezeleleri hafifçe ezin."),
];
