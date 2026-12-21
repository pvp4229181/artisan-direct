import { amountClips } from "../src/recordings.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  displayDesign,
  translateProduct,
  craftEnglish,
} from "../src/products.js";
import { listingSchema } from "../server/market.js";
import { parseListing, speechError } from "../src/speech.js";
import { hindi } from "../src/hindi.js";
import { initialData, deliveryMethods } from "../src/model.js";
test("Hindi dictation preserves the price and original description while buyers get English", async () => {
  const source = parseListing(
    "सफेद सूती कुर्ती पर फूलों की चिकनकारी कीमत आठ सौ पचास रुपये",
  );
  const translated = await translateProduct(source.description);
  assert.equal(translated, "White cotton kurti with floral Chikankari");
  const listing = listingSchema.parse({
    ...source,
    name: source.description,
    nameEn: translated,
    descriptionEn: translated,
    color: "सफेद",
    motif: "चिकनकारी",
    fabric: "Cotton",
    min: 10,
    img: "kurti-0.webp",
  });
  const buyer = displayDesign(listing, false);
  assert.equal(buyer.description, translated);
  assert.equal(buyer.color, "White");
  assert.equal(buyer.price, 850);
  assert.equal(displayDesign(listing, true).description, source.description);
  assert.equal(displayDesign(listing, true).name, source.description);
});
test("existing designs, free text and untranslated details survive the language switch", async () => {
  assert.equal(
    craftEnglish("लाल रंग की रेशमी साड़ी हाथ से बनाई गई है"),
    "Handmade red silk saree",
  );
  assert.equal(
    craftEnglish("गुलाबी सूती कुर्ती पर फूलों की कढ़ाई"),
    "Pink cotton kurti with floral embroidery",
  );
  assert.equal(
    craftEnglish("Handwoven cotton, 42 cm"),
    "Handwoven cotton, 42 cm",
  );
  assert.ok(
    (await translateProduct("नीली कुर्ती पर रहस्यमय कढ़ाई")).includes("रहस्यमय"),
  );
});
test("a supported browser can translate a description outside the built-in vocabulary", async () => {
  const orig = globalThis.Translator;
  try {
    globalThis.Translator = {
      create: async (options) => {
        assert.equal(options.sourceLanguage, "hi");
        assert.equal(options.targetLanguage, "en");
        return {
          translate: async (text) =>
            text === "बांस की टोकरी" ? "Bamboo basket" : "",
        };
      },
    };
    assert.equal(await translateProduct("बांस की टोकरी"), "Bamboo basket");
  } finally {
    globalThis.Translator = orig;
  }
});
test("Hindi equivalents exist for demo designs, delivery choices and speech failures", () => {
  for (const d of initialData().designs)
    for (const field of ["name", "color", "motif", "fabric"])
      assert.ok(hindi[d[field]], d[field]);
  for (const term of deliveryMethods) assert.ok(hindi[term]);
  for (const err of [
    "timeout",
    "network",
    "no-speech",
    "not-allowed",
    "unsupported",
    "language-not-supported",
    "aborted",
    "audio-capture",
    "unknown",
  ])
    assert.ok(hindi[speechError(err)], err);
});
test("spoken Hindi rupee amounts use complete number words and Indian place values", () => {
  assert.deepEqual(amountClips(850), ["price", 8, 100, 50, "rupees"]);
  assert.deepEqual(amountClips("42500"), ["price", 42, 101, 5, 100, "rupees"]);
  assert.deepEqual(amountClips(123456), [
    "price",
    1,
    102,
    23,
    101,
    4,
    100,
    56,
    "rupees",
  ]);
  assert.deepEqual(amountClips(1000000), ["price", 10, 102, "rupees"]);
  assert.deepEqual(amountClips(""), []);
});
