import test from "node:test";
import assert from "node:assert/strict";
import {
  sampleRequest,
  sampleReply,
  sampleEnglish,
  sampleHindi,
  requestHindi,
  translateMessage,
  localTranslation,
} from "../src/messages.js";
import { change, view, InputError } from "../server/market.js";
import { day, initialData } from "../src/model.js";

test("demo translation works without speech or language downloads", async () => {
  assert.equal(await translateMessage(sampleRequest, "en"), sampleHindi);
  assert.equal(await translateMessage(sampleReply, "hi"), sampleEnglish);
  assert.equal(
    await translateMessage(
      "हाँ हम तीन हफ्तों में डिलीवरी कर सकते हैं हर कुर्ती अलग पैक करेंगे",
      "hi",
    ),
    sampleEnglish,
  );
});

test("quantity, dates, work, colour, sizes and translated note all reach Hindi speech", () => {
  const summary = requestHindi(
    {
      qty: 70,
      embroidery: "Basic",
      color: "Red",
      sizes: "Mixed S–XL",
      pin: "208001",
      due: "2027-02-14",
    },
    localTranslation("Can you deliver in 10 days?", "en"),
  );
  for (const part of [
    "70 पीस",
    "हल्की",
    "लाल",
    "छोटे",
    "2 0 8 0 0 1",
    "14",
    "10 दिनों",
  ])
    assert.ok(summary.includes(part), part);
});

test("Hindi speech retains prices, dates and quantity", async () => {
  assert.equal(
    await translateMessage("हाँ हम दस दिन में डिलीवरी कर सकते हैं", "hi"),
    "Yes, we can deliver in 10 days.",
  );
  assert.equal(
    await translateMessage("हम पचास पीस दस दिन में बना सकते हैं", "hi"),
    "We can make 50 pieces in 10 days.",
  );
  assert.equal(
    await translateMessage("आठ सौ पचास रुपये प्रति पीस", "hi"),
    "The price is ₹850 per piece.",
  );
  assert.equal(
    await translateMessage("मुझे दस दिन का अतिरिक्त समय चाहिए", "hi"),
    null,
  );
});

test("unfamiliar messages use the correct browser translation direction", async () => {
  const calls = [];
  globalThis.Translator = {
    create: async (options) => {
      calls.push(options);
      return {
        translate: async (text) =>
          text === "मुझे दस दिन का अतिरिक्त समय चाहिए"
            ? "I need another ten days."
            : "क्या इस पर मोती लगा सकते हैं?",
      };
    },
  };
  try {
    assert.equal(
      await translateMessage("मुझे दस दिन का अतिरिक्त समय चाहिए", "hi"),
      "I need another ten days.",
    );
    assert.equal(
      await translateMessage("Can you add pearls?", "en"),
      "क्या इस पर मोती लगा सकते हैं?",
    );
    assert.deepEqual(calls, [
      { sourceLanguage: "hi", targetLanguage: "en" },
      { sourceLanguage: "en", targetLanguage: "hi" },
    ]);
  } finally {
    delete globalThis.Translator;
  }
});

test("messages remain with their request, server assigns authors and stale updates fail", () => {
  const artisan = { role: "artisan", id: "studio" },
    buyer = { role: "buyer", id: "shop" };
  const market = {
    designs: [],
    jobs: [
      {
        id: "order",
        version: 1,
        stage: "Requested",
        buyerId: buyer.id,
        design: { ...initialData().designs[0], owner: artisan.id, price: 850 },
      },
    ],
    saved: {},
  };
  const cmd = {
    id: "order",
    action: "message",
    version: 1,
    payload: { role: "buyer", hi: sampleReply, en: sampleEnglish },
  };
  assert.throws(
    () => change(market, { ...artisan, id: "other" }, cmd),
    InputError,
  );
  assert.throws(
    () => change(market, { ...buyer, id: "other" }, cmd),
    InputError,
  );
  change(market, artisan, cmd);
  assert.throws(() => change(market, artisan, cmd), InputError);
  change(market, buyer, {
    ...cmd,
    version: 2,
    payload: { en: sampleRequest, hi: sampleHindi },
  });
  assert.equal(market.jobs[0].stage, "Requested");
  change(market, artisan, {
    id: "order",
    version: 3,
    action: "quote",
    payload: {
      qty: 50,
      unitPrice: 850,
      embroidery: "Basic",
      fee: 0,
      method: "Courier",
      dispatch: day(2),
      arrival: day(6),
    },
  });
  const [job] = view(market, buyer).jobs;
  assert.equal(job.messages[0].role, "artisan");
  assert.equal(job.messages[1].role, "buyer");
  assert.equal(job.messages[0].en, sampleEnglish);
  assert.equal(job.quote.total, 42500);
  assert.equal(job.previousTerms, undefined);
});
