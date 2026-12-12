import test from "node:test";
import assert from "node:assert/strict";
import { yas, evre } from "./yas.js";
import { analizEt, tarifOner, makro, besinBul, sevme } from "./analiz.js";
import { TARIFLER, BESINLER, KURALLAR } from "./veri.js";

test("yaş hesabı", () => {
  assert.deepEqual(yas("2026-03-10", new Date(2026, 10, 15)), { ay: 8, gun: 5 });
  assert.deepEqual(yas("2026-03-10", new Date(2026, 10, 10)), { ay: 8, gun: 0 });
  assert.deepEqual(yas("2026-01-31", new Date(2026, 1, 28)), { ay: 1, gun: 0 });
  assert.equal(evre(7).ad, "6-8 ay");
  assert.equal(evre(9).ad, "9-11 ay");
  assert.equal(evre(12).ad, "12-23 ay");
});

test("yasaklar yaşa göre değişir", () => {
  for (const m of ["ballı yoğurt", "bal", "tuz", "inek sütü", "şekerli elma", "pekmez", "bütün fındık", "çay", "sütlü irmik"]) {
    assert.equal(analizEt(m, 7).sonuc, "uygun-degil", m);
  }
  assert.equal(analizEt("bal", 13).sonuc, "uygun");
  assert.equal(analizEt("yoğurt, süt", 13).sonuc, "uygun");
});

test("benzer adlar yanlış alarm vermez", () => {
  for (const m of ["balkabağı, zeytinyağı", "tuzsuz ekmek", "anne sütü, yulaf", "havuç püresi"]) {
    assert.equal(analizEt(m, 7).sonuc, "uygun", m);
  }
  assert.equal(analizEt("balık", 7).uyarilar.some((u) => u.baslik.startsWith("Bal (")), false);
});

test("tanınmayan malzeme uygun sayılmaz, alerji kaydı engeller", () => {
  assert.equal(analizEt("havuç, kuşkonmaz", 7).sonuc, "belirsiz");
  assert.equal(analizEt("yumurta", 7, ["yumurta"]).sonuc, "uygun-degil");
  assert.equal(analizEt("havuç", 4).sonuc, "uygun-degil");
});

test("makro ve gram okuma", () => {
  assert.equal(makro({ "zeytinyağı": 5 }).yag, 5);
  assert.equal(analizEt("muz 100 g", 7).makro.karb, 22.8);
});

test("tarifler yaşa ve malzemeye uygun", () => {
  const o = tarifOner(TARIFLER, "havuç, patates, kırmızı mercimek", 7);
  assert.equal(o[0].eksik.length, 0);
  assert.ok(o.every((x) => x.tarif.ay <= 7));
  for (const t of TARIFLER) for (const m of Object.keys(t.malzeme)) assert.ok(BESINLER.some((b) => b.ad === m), m);
  for (const t of TARIFLER) assert.notEqual(analizEt(Object.keys(t.malzeme).join(", "), t.ay).sonuc, "uygun-degil", t.ad);
  assert.equal(besinBul("mercimek").ad, "kırmızı mercimek");
});

const ozet = (m) => analizEt(m, 7).anlasilan.map((x) => [x.ad, x.miktar, x.birim, x.gram]);

test("Türkçe karaktersiz yazım ve trabzon hurması", () => {
  const a = analizEt("yogurt, trabzon hurması, tahin", 7);
  assert.deepEqual([a.sonuc, a.taninmayan], ["uygun", []]);
  assert.deepEqual(Object.keys(a.malzeme), ["yoğurt", "trabzon hurması", "tahin"]);
});

test("miktar ve birimler; yazılmazsa 1 tane", () => {
  assert.deepEqual(ozet("muz"), [["muz", 1, "tane", 100]]);
  assert.deepEqual(ozet("2 yemek kaşığı yoğurt"), [["yoğurt", 2, "yemek kaşığı", 30]]);
  assert.deepEqual(ozet("yarım elma"), [["elma", 0.5, "tane", 75]]);
  assert.deepEqual(ozet("1,5 muz, 1/2 avokado"), [["muz", 1.5, "tane", 150], ["avokado", 0.5, "tane", 75]]);
  assert.deepEqual(ozet("bir çay kaşığı tahin"), [["tahin", 1, "çay kaşığı", 5]]);
  assert.deepEqual(ozet("küçük boy bir havuç"), [["havuç", 1, "tane", 42]]);
  assert.deepEqual(ozet("yoğurt 60g, yarım su bardağı kefir"), [["yoğurt", 60, "g", 60], ["kefir", 0.5, "su bardağı", 100]]);
  assert.deepEqual(ozet("iki adet kayisi"), [["kayısı", 2, "tane", 70]]);
});

test("ekli yazımlar ve yazım hatası", () => {
  assert.equal(analizEt("yoğurdu, ekmeği", 7).taninmayan.length, 0);
  assert.equal(besinBul("brokolli").ad, "brokoli");
  assert.equal(analizEt("çay kaşığı zeytinyağı", 7).sonuc, "uygun");
  assert.equal(analizEt("bir bardak cay", 7).sonuc, "uygun-degil");
});

test("her besin kendi adıyla tanınır", () => {
  for (const b of BESINLER.filter((x) => x.ad !== "su")) assert.equal(besinBul(b.ad)?.ad, b.ad, b.ad);
});

test("sevme puanı sırayı değiştirir, tarif silmez", () => {
  const onceki = tarifOner(TARIFLER, "havuç, kabak", 7);
  const sonraki = tarifOner(TARIFLER, "havuç, kabak", 7, { "kabak": 5, "havuç": 1 });
  assert.equal(sonraki.length, onceki.length);
  assert.equal(sonraki[0].tarif.ad, "Kabak püresi");
  assert.equal(sevme({ muz: 1 }, { muz: 5 }).yuzde, 100);
  assert.equal(sevme({ muz: 1 }, { muz: 1 }).yuzde, 0);
});

test("yazılan her yiyecek toplama girer", () => {
  for (const k of KURALLAR) for (const t of k.terimler) assert.ok(besinBul(t), t);
  const a = analizEt("2 bisküvi, 1 tatlı kaşığı bal, 100 ml süt", 7);
  assert.deepEqual(a.anlasilan.map((x) => [x.ad, x.gram]), [["bisküvi", 16], ["bal", 10], ["süt", 100]]);
  assert.equal(Math.round(a.makro.karb * 10) / 10, 24.5);
});

test("toz ya da ezme yazılınca boğulma uyarısı çıkmaz", () => {
  const bogulma = (m) => analizEt(m, 7).uyarilar.some((u) => u.baslik.startsWith("Boğulma"));
  for (const m of ["1 toz ceviz", "ceviz tozu", "fıstık tozu", "toz halinde badem", "ceviz ezmesi", "üzüm ezmesi"]) {
    assert.equal(bogulma(m), false, m);
    assert.deepEqual(analizEt(m, 7).taninmayan, [], m);
  }
  for (const m of ["ceviz", "muz ezmesi ve ceviz", "toz şeker ve fındık", "toz ceviz, bütün ceviz"]) assert.equal(bogulma(m), true, m);
  assert.ok(analizEt("toz ceviz", 7).uyarilar.some((u) => u.baslik.includes("alerjen")));
});
