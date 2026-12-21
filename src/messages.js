import { numberDigits } from "./speech.js";
import { hindi } from "./hindi.js";
import { dateText } from "./model.js";
import { hasHindi } from "./products.js";

export const sampleRequest =
  "Can you deliver in three weeks? Please pack each kurti separately.";
export const sampleReply =
  "हाँ, हम तीन हफ़्तों में डिलीवरी कर सकते हैं। हर कुर्ती अलग पैक करेंगे।";
export const sampleEnglish =
  "Yes, we can deliver in three weeks. We’ll pack each kurti separately.";
export const sampleHindi =
  "क्या आप तीन हफ़्तों में डिलीवरी कर सकते हैं? कृपया हर कुर्ती अलग पैक करें।";
export const demoAudio =
  "खरीदार को क्रीम रंग की पचास कुर्तियाँ चाहिए। भारी कढ़ाई, छोटे से एक्स एल तक के साइज़। क्या आप तीन हफ़्तों में डिलीवरी कर सकते हैं? कृपया हर कुर्ती अलग पैक करें।";

// These common expressions also work without a downloaded translation model.
const pairs = [
  ["Please use eco-friendly packaging.", "कृपया पर्यावरण के अनुकूल पैकिंग करें।"],
  ["Please pack them individually.", "कृपया इन्हें अलग अलग पैक करें।"],
  ["Please deliver before Diwali.", "कृपया दिवाली से पहले डिलीवरी करें।"],
  ["Can you send these before Diwali?", "क्या आप इन्हें दिवाली से पहले भेज सकते हैं?"],
  ["Can you deliver before Diwali?", "क्या आप दिवाली से पहले डिलीवरी कर सकते हैं?"],
  ["Please share your best price.", "कृपया अपना सबसे अच्छा दाम बताएं।"],
  ["Please confirm the delivery date.", "कृपया डिलीवरी की तारीख पक्की करें।"],
  ["How much will delivery cost?", "डिलीवरी में कितना खर्च आएगा?"],
  ["How long will it take?", "कितना समय लगेगा?"],
  ["What is the price per piece?", "एक पीस का दाम क्या है?"],
  ["I can do it.", "मैं कर सकता हूं।"],
  ["I can do it.", "मैं कर सकती हूं।"],
  ["Yes, that’s possible.", "हां हो जाएगा।"],
  ["Yes, that’s possible.", "जी हां हो जाएगा।"],
  ["Yes, that’s possible.", "हां यह हो सकता है।"],
  ["Yes, that’s possible.", "हाँ बिल्कुल।"],
  ["Yes, we can do it.", "हाँ हम कर सकते हैं।"],
  ["Yes, I can do it.", "हां मैं कर सकता हूं।"],
  ["Yes, I can do it.", "हां मैं कर सकती हूं।"],
  ["Yes, I can make it.", "हाँ मैं बना सकता हूँ।"],
  ["Yes, I can make it.", "हाँ मैं बना सकती हूँ।"],
  ["Yes, we can make it.", "हाँ हम बना सकते हैं।"],
  ["Yes, I will send it.", "हां मैं भेज दूंगा।"],
  ["Yes, I will send it.", "हां मैं भेज दूंगी।"],
  ["We’ll pack each piece separately.", "हम हर पीस अलग पैक करेंगे।"],
  ["We will deliver before Diwali.", "हम दिवाली से पहले डिलीवरी करेंगे।"],
  ["I will send a sample.", "मैं सैंपल भेज दूंगा।"],
  ["I will send a sample.", "मैं सैंपल भेज दूंगी।"],
  ["Yes.", "जी हाँ।"],

  [sampleRequest, sampleHindi],
  [sampleEnglish, sampleReply],
  ["Please pack each kurti separately.", "कृपया हर कुर्ती अलग पैक करें।"],
  ["Can you deliver in three weeks?", "क्या आप तीन हफ़्तों में डिलीवरी कर सकते हैं?"],
  [
    "Yes, we can deliver in three weeks.",
    "हाँ, हम तीन हफ़्तों में डिलीवरी कर सकते हैं।",
  ],
  ["We’ll pack each kurti separately.", "हर कुर्ती अलग पैक करेंगे।"],
  ["Please pack each piece separately.", "कृपया हर पीस अलग पैक करें।"],
  ["Can you deliver on time?", "क्या समय पर डिलीवरी हो सकती है?"],
  ["When can you deliver?", "आप कब तक डिलीवरी कर सकते हैं?"],
  ["What is your best price?", "आपका सबसे अच्छा दाम क्या है?"],
  ["Can you reduce the price?", "क्या आप दाम कम कर सकते हैं?"],
  ["Is delivery included?", "क्या डिलीवरी का खर्च शामिल है?"],
  ["Please send a sample first.", "कृपया पहले एक नमूना भेजें।"],
  ["Please use cotton fabric.", "कृपया सूती कपड़ा इस्तेमाल करें।"],
  ["Three-quarter sleeves", "तीन चौथाई आस्तीन"],
  ["Please use three-quarter sleeves.", "कृपया तीन चौथाई आस्तीन रखें।"],
  ["Full sleeves", "पूरी आस्तीन"],
  ["Half sleeves", "आधी आस्तीन"],
  ["Please add our logo.", "कृपया हमारा लोगो लगाएँ।"],
  ["Yes, we can do that.", "हाँ हम ऐसा कर सकते हैं।"],
  ["Yes, I can do that.", "हाँ मैं ऐसा कर सकता हूँ।"],
  ["Yes, I can do that.", "हाँ मैं ऐसा कर सकती हूँ।"],
  ["Yes, we can deliver on time.", "हाँ हम समय पर डिलीवरी कर सकते हैं।"],
  ["Delivery is included.", "डिलीवरी का खर्च शामिल है।"],
  ["Delivery is extra.", "डिलीवरी का खर्च अलग है।"],
  ["Thank you.", "धन्यवाद।"],
  ["Yes.", "हाँ।"],
  ["No.", "नहीं।"],
];
function normalise(text) {
  return text
    .normalize()
    .toLowerCase()
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 2406))
    .replace(/[.,!?।:]/g, " ")
    .replace(/[\u093c]/g, "")
    .replace(/ँ/g, "ं")
    .replace(/\s+/g, " ")
    .trim();
}
function translatePart(text, from) {
  const key = normalise(text);
  const pair = pairs.find((p) => normalise(p[from === "en" ? 0 : 1]) === key);
  if (pair) return pair[from === "en" ? 1 : 0];
  let match;
  if (from === "en") {
    if (
      (match = key.match(
        /^(?:i need|i want|please send|we need) (\d+) (?:pieces|pcs|kurtis) (?:with )?(heavy|light|basic) embroidery(?: (?:in|within) (\d+) days)?$/,
      ))
    )
      return (
        "मुझे " +
        match[1] +
        " पीस " +
        (match[2] === "heavy" ? "भारी" : "हल्की") +
        " कढ़ाई के साथ" +
        (match[3] ? " " + match[3] + " दिनों में" : "") +
        " चाहिए।"
      );
    if (
      (match = key.match(
        /^can you (?:deliver|ship)(?: (?:it|them|the order))? (?:within|in) (\d+) days?$/,
      ))
    )
      return "क्या आप " + match[1] + " दिनों में डिलीवरी कर सकते हैं?";
    if (
      (match = key.match(
        /^i (?:need|want) (\d+) (pieces|kurtis)(?: (?:in|within) (\d+) days)?$/,
      ))
    )
      return (
        "मुझे " +
        match[1] +
        (match[2] === "pieces" ? " पीस" : " कुर्तियाँ") +
        (match[3] ? " " + match[3] + " दिन में" : "") +
        " चाहिए।"
      );
    if (
      (match = key.match(
        /^(?:please )?(?:deliver|ship)(?: it| the order)? (?:in|within) (\d+) days$/,
      ))
    )
      return "कृपया " + match[1] + " दिनों में डिलीवरी करें।";
    if (
      (match = key.match(
        /^please (?:change|reduce) the quantity to (\d+)(?: pieces)?$/,
      ))
    )
      return "कृपया मात्रा " + match[1] + " पीस कर दें।";
  } else {
    const numeric = numberDigits(
      key.replace(/₹\s*([0-9]+)/g, "$1 रुपये"),
    ).replace(/^1 पीस /, "एक पीस ");
    if (
      (match = numeric.match(
        /^(हां |जी हां |जी )?(हम |मैं )?(?:आपको )?(\d+) (?:पीस|कुर्तियां|कुर्ती) (\d+) दिन(?:ों)? में (बना|तैयार कर|भेज|डिलीवर कर|डिलीवरी कर) (?:सकते हैं|सकता हूं|सकती हूं|देंगे|दूंगा|दूंगी)$/,
      ))
    ) {
      const who = match[2] === "मैं " ? "I" : "we";
      const verb =
        match[5] === "भेज"
          ? "dispatch"
          : match[5].startsWith("डिली")
            ? "deliver"
            : "make";
      return (
        (match[1] ? "Yes, " + who : who === "I" ? "I" : "We") +
        " can " +
        verb +
        " " +
        match[3] +
        " pieces in " +
        match[4] +
        " days."
      );
    }
    if (
      (match = numeric.match(
        /^(?:डिलीवरी|डिलिवरी|भेजने)(?: का खर्च| खर्च| चार्ज| के)? (\d+) (?:रुपये|रुपए)(?: है| होगा| लगेगा| लगेंगे)?$/,
      ))
    )
      return "Delivery costs ₹" + match[1] + ".";
    if (
      (match = numeric.match(
        /^(हां |जी हां |जी )?(हम |मैं )?(?:इसे |आपको |माल )?(\d+) दिन(?:ों)? में (?:डिलीवरी |डिलीवर |तैयार |बना )?(?:दूंगा|दूंगी|देंगे|सकते हैं|सकता हूं|सकती हूं|भेज दूंगा|भेज दूंगी|कर (?:देंगे|दूंगा|दूंगी|सकते हैं|सकता हूं|सकती हूं)|भेज देंगे|दे देंगे|हो जाएगा|हो जाएगी)$/,
      ))
    ) {
      const subject = match[2] === "मैं " ? "I" : "we";
      return (
        (match[1] ? "Yes, " + subject : subject === "I" ? "I" : "We") +
        (numeric.includes("तैयार") || numeric.includes("बना")
          ? " can have it ready"
          : numeric.includes("भेज")
            ? " can dispatch"
            : " can deliver") +
        " in " +
        match[3] +
        " days."
      );
    }
    if (
      (match = numeric.match(
        /^(\d+) (?:रुपये|रुपए) (?:प्रति |एक )?पीस(?: है| होगा| का है| लगेगा)?$/,
      ))
    )
      return "The price is ₹" + match[1] + " per piece.";
    if (
      (match = numeric.match(
        /^(?:एक पीस का |प्रति पीस )?(?:दाम |कीमत |रेट )?(\d+) (?:रुपये|रुपए|रुपए प्रति पीस|रुपये प्रति पीस)(?: है| होगा| होगी)?$/,
      ))
    )
      return (
        "The price is ₹" +
        match[1] +
        (numeric.includes("पीस") ? " per piece." : ".")
      );
  }
  return null;
}
export function localTranslation(text, from) {
  if (!text.trim()) return null;
  const whole = translatePart(text, from);
  if (whole) return whole;
  const parts = text.split(/(?<=[.!?।])\s+/).map((x) => translatePart(x, from));
  return parts.every(Boolean) ? parts.join(" ") : null;
}
const engines = new Map();
export async function translateMessage(input, from, timeout = 15000) {
  const text = input.trim();
  if (!text) return "";
  if (from === "hi" && !hasHindi(text)) return text;
  if (from === "en" && !/[a-z]/i.test(text) && hasHindi(text)) return text;
  const known = localTranslation(text, from);
  if (known) return known;
  if (!globalThis.Translator?.create) return null;
  let timer;
  try {
    if (!engines.has(from)) {
      const pending = globalThis.Translator.create({
        sourceLanguage: from,
        targetLanguage: from === "en" ? "hi" : "en",
      }).catch(() => {
        engines.delete(from);
        return null;
      });
      engines.set(from, pending);
    }
    const translated = await Promise.race([
      engines.get(from).then((engine) => engine?.translate(text)),
      new Promise((resolve) => {
        timer = setTimeout(resolve, timeout);
      }),
    ]);
    if (
      !translated?.trim() ||
      translated.length > 1200 ||
      hasHindi(translated) !== (from === "en")
    )
      return null;
    return translated.trim();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
const colours = {
  red: "लाल",
  green: "हरा",
  white: "सफ़ेद",
  pink: "गुलाबी",
  blue: "नीला",
  yellow: "पीला",
  black: "काला",
  purple: "बैंगनी",
  cream: "क्रीम",
  navy: "गहरा नीला",
};
export function requestHindi(r, note) {
  const colour = hindi[r.color] || colours[r.color.toLowerCase()] || r.color;
  const size = hindi[r.sizes] || r.sizes;
  return [
    "खरीदार को " + r.qty + " पीस चाहिए।",
    "रंग " + colour + "।",
    hindi[r.embroidery] + " कढ़ाई।",
    "साइज़ " + size + "।",
    "डिलीवरी पिन कोड " + r.pin.split("").join(" ") + "।",
    dateText(r.due, true) + " तक चाहिए।",
    note,
  ]
    .filter(Boolean)
    .join(" ");
}
