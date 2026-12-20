import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { change, view, InputError } from "../server/market.js";
import { day } from "../src/model.js";
import { parseListing } from "../src/speech.js";

test("one utterance fills the description and price without treating a size as a price", () => {
  const description = "सफेद सूती कुर्ती पर फूलों की चिकनकारी";
  for (const suffix of [
    "कीमत आठ सौ पचास रुपये।",
    "₹८५०",
    "और इसकी कीमत है 850 रुपये प्रति पीस",
    "price 850",
  ]) {
    assert.deepEqual(parseListing(description + ", " + suffix), {
      description,
      price: 850,
    });
  }
  assert.deepEqual(parseListing("कुर्ती साइज 42 कीमत ₹1,250"), {
    description: "कुर्ती साइज 42",
    price: 1250,
  });
});

test("description and price can be dictated separately, including corrections", () => {
  assert.deepEqual(parseListing("नीली कुर्ती"), { description: "नीली कुर्ती" });
  for (const phrase of ["एक हजार दो सौ", "१२०० रुपये", "कीमत 1,200"]) {
    assert.deepEqual(parseListing(phrase), { description: "", price: 1200 });
  }
  assert.equal(parseListing("900 रुपये या 850 रुपये").ambiguous, true);
  for (const phrase of [
    "कीमत शून्य",
    "कीमत 50 90",
    "कीमत 800.25 रुपये",
    "कीमत 1000001",
    "कीमत पता नहीं",
  ]) {
    assert.equal(parseListing(phrase).invalid, true);
  }
});

test("only owners manage their listings and only the two parties see a request", () => {
  const market = { designs: [], jobs: [], saved: {} };
  const artisan = { role: "artisan", id: randomUUID(), name: "Studio" };
  const buyer = { role: "buyer", id: randomUUID(), name: "Boutique" };
  const otherArtisan = { ...artisan, id: randomUUID() };
  const otherBuyer = { ...buyer, id: randomUUID() };
  const id = randomUUID();
  const payload = {
    ...parseListing("सूती कुर्ती कीमत आठ सौ पचास रुपये"),
    name: "सूती कुर्ती",
    img: "kurti-0.webp",
    color: "As pictured",
    fabric: "Cotton",
    motif: "Chikankari",
    min: 10,
  };
  const list = { action: "list", id, payload };
  assert.throws(() => change(market, buyer, list), InputError);
  change(market, artisan, list);
  assert.equal(view(market, buyer).designs[0].price, 850);
  assert.equal(view(market, otherArtisan).designs.length, 0);
  for (const user of [buyer, otherArtisan])
    assert.throws(
      () => change(market, user, { action: "delete", id }),
      InputError,
    );
  change(market, buyer, { action: "save", id, payload: true });
  const jobId = randomUUID();
  const spec = { qty: 50, embroidery: "Heavy" };
  change(market, buyer, {
    action: "request",
    id,
    jobId,
    payload: {
      ...spec,
      color: "White",
      sizes: "S-XL",
      pin: "208001",
      due: day(20),
      notes: "",
    },
  });
  const quote = {
    id: jobId,
    action: "quote",
    version: 1,
    payload: {
      ...spec,
      unitPrice: 850,
      method: "Courier",
      fee: 0,
      dispatch: day(2),
      arrival: day(5),
    },
  };
  for (const user of [buyer, otherArtisan])
    assert.throws(() => change(market, user, quote), InputError);
  change(market, artisan, quote);
  assert.throws(() => change(market, artisan, quote), InputError);
  for (const user of [otherArtisan, otherBuyer])
    assert.deepEqual(view(market, user).jobs, []);
  change(market, artisan, { action: "delete", id });
  const data = view(market, buyer);
  assert.deepEqual(data.saved, []);
  assert.deepEqual(data.designs, []);
  assert.equal(data.jobs[0].quote.total, 42500);
  assert.equal(data.jobs[0].previousTerms, undefined);
  assert.equal(data.jobs[0].design.img, payload.img);
});
