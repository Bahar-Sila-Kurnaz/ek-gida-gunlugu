import test from "node:test";
import assert from "node:assert/strict";
import { yas, evre } from "./yas.js";
import { analizEt, tarifOner, makro, besinBul } from "./analiz.js";
import { TARIFLER, BESINLER } from "./veri.js";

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
  assert.equal(analizEt("bal", 13).sonuc, "belirsiz");
  assert.equal(analizEt("yoğurt, süt", 13).sonuc, "uygun");
});

test("benzer adlar yanlış alarm vermez", () => {
  for (const m of ["balkabağı, zeytinyağı", "tuzsuz ekmek", "anne sütü, yulaf", "havuç püresi"]) {
    assert.equal(analizEt(m, 7).sonuc, "uygun", m);
  }
  assert.equal(analizEt("balık", 7).uyarilar.some((u) => u.baslik.startsWith("Bal (")), false);
});

test("tanınmayan malzeme uygun sayılmaz, alerji kaydı engeller", () => {
  assert.equal(analizEt("havuç, kereviz", 7).sonuc, "belirsiz");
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
