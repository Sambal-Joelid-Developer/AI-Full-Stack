// Foto menu dipotong dari papan menu cabang PSPT (foto bulat per lauk).
// Kuncinya nama menu persis seperti di database; kalau nama di papan beda, ditulis di komentar.
// Menu yang belum ada fotonya (minuman, peda, jengkol, dll.) tetap pakai ikon emoji.
import ayam from "../assets/images/menu/ayam.webp";
import cekerBoneless from "../assets/images/menu/ceker-boneless.webp";
import cumi from "../assets/images/menu/cumi.webp";
import ikanBandeng from "../assets/images/menu/ikan-bandeng.webp";
import ikanBelah from "../assets/images/menu/ikan-belah.webp";
import jukutGoreng from "../assets/images/menu/jukut-goreng.webp";
import kangkung from "../assets/images/menu/kangkung.webp";
import kolGoreng from "../assets/images/menu/kol-goreng.webp";
import lele from "../assets/images/menu/lele.webp";
import mieGorengJoelid from "../assets/images/menu/mie-goreng-joelid.webp";
import nasiPutih from "../assets/images/menu/nasi-putih.webp";
import nila from "../assets/images/menu/nila.webp";
import osengToge from "../assets/images/menu/oseng-toge.webp";
import pete from "../assets/images/menu/pete.webp";
import telurBarendo from "../assets/images/menu/telur-barendo.webp";
import tempeTahu from "../assets/images/menu/tempe-tahu.webp";
import terongGoreng from "../assets/images/menu/terong-goreng.webp";
import { apiAssetUrl } from "../utils/apiAsset";

const PHOTOS = {
  ayam,
  "ceker boneless": cekerBoneless,
  cumi,
  "bandeng presto": ikanBandeng, // di papan: "Ikan Bandeng", harga sama Rp18.000
  "ikan belah": ikanBelah,
  "jukut goreng": jukutGoreng,
  "oseng kangkung": kangkung, // di papan: "Kangkung"
  "kol goreng": kolGoreng,
  lele,
  "mie goreng joelid": mieGorengJoelid,
  "nasi putih": nasiPutih,
  nila,
  "oseng toge": osengToge,
  pete,
  "telur dadar": telurBarendo, // di papan: "Telur Barendo", harga sama Rp8.000
  tahu: tempeTahu, // tahu & tempe difoto berdua dalam satu piring
  tempe: tempeTahu,
  "terong goreng": terongGoreng,
};

export function menuPhoto(name) {
  return PHOTOS[String(name ?? "").trim().toLowerCase()] ?? null;
}

// Foto yang dipakai di kartu menu: unggahan admin dulu, lalu foto bawaan dari papan menu, kalau tidak ada null (emoji).
export function dishPhoto(item) {
  return apiAssetUrl(item?.image_url) ?? menuPhoto(item?.name);
}

// Ikon cadangan per kategori untuk menu yang belum punya foto.
export const CATEGORY_EMOJI = { Nasi: "🍚", Lauk: "🍗", Sayur: "🥬", Mie: "🍜", Minuman: "🥤" };
export const MENU_CATEGORIES = Object.keys(CATEGORY_EMOJI);
