import test from "node:test";
import assert from "node:assert/strict";
import {
  initialData,
  calculate,
  day,
  transition,
  status,
  rates,
} from "../src/model.js";
import { example } from "../src/model.js";
import { parseSpeech, transcript, speechError } from "../src/speech.js";

test("Hindi recognition combines the entire utterance and handles punctuation", () => {
  const result = transcript([
    [{ transcript: "२५ कुरतियाँ," }],
    [{ transcript: " हल्की कढ़ाई। " }],
    [{ transcript: "डिलीवरी ₹500." }],
  ]);
  assert.deepEqual(parseSpeech(result), {
    qty: 25,
    embroidery: "Basic",
    fee: 500,
  });
  assert.match(speechError("not-allowed"), /blocked/);
  assert.match(speechError("network"), /speech service/);
});

const request = { stage: "Requested", design: initialData().designs[0] };
const terms = {
  qty: 50,
  embroidery: "Heavy",
  fee: 700,
  costs: rates,
  method: "Courier",
  dispatch: day(10),
  arrival: day(14),
};
const quoted = transition(request, "artisan", "quote", terms);
const accepted = transition(quoted, "buyer", "accept", "Sample Lane");
const sent = transition(accepted, "buyer", "pay");
const paid = transition(sent, "artisan", "confirm");

test("Hindi quantities and delivery amounts stay separate", () => {
  assert.deepEqual(parseSpeech(example), {
    qty: 50,
    embroidery: "Heavy",
    fee: 700,
  });
  assert.deepEqual(parseSpeech("२५ कुर्तियाँ साधारण कढ़ाई १,२०० रुपये"), {
    qty: 25,
    embroidery: "Basic",
    fee: 1200,
  });
  assert.deepEqual(parseSpeech("डिलीवरी 700"), { fee: 700 });
  assert.deepEqual(
    parseSpeech("पच्चीस कुर्तियों का कोटेशन बनाओ, भारी कढ़ाई के साथ।"),
    { qty: 25, embroidery: "Heavy" },
  );
  assert.deepEqual(parseSpeech("भारी या साधारण"), {});
});
test("delivery added after markup, internal rates excluded from quote", () => {
  assert.equal(quoted.quote.total, 36700);
  assert.equal(quoted.quote.costs, undefined);
  assert.equal(calculate({ ...terms, qty: 25, fee: 0 }).total, 18300);
  assert.equal(
    calculate({ ...terms, qty: 25, fee: 0, embroidery: "Basic" }).total,
    14700,
  );
});
test("reject duplicate acceptance and premature shipment", () => {
  assert.throws(() => transition(accepted, "buyer", "accept", "Sample Lane"));
  assert.throws(() => transition(sent, "artisan", "ship", { qty: 30 }));
  assert.throws(() => transition(sent, "buyer", "confirm"));
});
test("split orders require both deliveries and enforce remaining quantity", () => {
  const first = transition(paid, "artisan", "ship", { qty: 30, ref: "A" });
  assert.throws(() =>
    transition(first, "artisan", "ship", { qty: 21, ref: "B" }),
  );
  assert.throws(() =>
    transition(first, "artisan", "ship", { qty: 20, ref: "A" }),
  );
  assert.equal(status(first), "Partly dispatched");
  const both = transition(first, "artisan", "ship", { qty: 20, ref: "B" });
  const partial = transition(both, "buyer", "receive", "B");
  assert.equal(status(partial), "Dispatched");
  assert.equal(
    status(transition(partial, "buyer", "receive", "A")),
    "Delivered",
  );
});
test("a pickup is complete at handover", () => {
  const pickup = {
    ...paid,
    quote: { ...paid.quote, method: "Buyer pickup", fee: 0 },
  };
  assert.equal(
    status(transition(pickup, "artisan", "ship", { qty: 50, ref: "A" })),
    "Collected",
  );
});
