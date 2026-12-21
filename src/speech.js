export function speechError(code) {
  switch (code) {
    case "timeout":
      return "The microphone did not start. Check site permissions or open the demo directly in Chrome.";
    case "not-allowed":
    case "NotAllowedError":
    case "SecurityError":
      return "Microphone access is blocked. Allow the microphone in site and device settings, or open the demo directly in Chrome.";
    case "audio-capture":
      return "The microphone is unavailable. Check your input device and close any app using it.";
    case "network":
      return "The browser could not reach its speech service. Check your connection or use keyboard dictation.";
    case "service-not-allowed":
    case "unsupported":
      return "Speech recognition is unavailable in this browser. Open the link directly in Chrome or use keyboard dictation.";
    case "language-not-supported":
      return "This browser does not support Hindi speech. Try Hindi keyboard dictation.";
    case "no-speech":
      return "No clear speech detected. Try again after you see Listening.";
    case "aborted":
      return "Recording cancelled. Tap बोलें to try again.";
    default:
      return "Speech recognition stopped. Try again or use keyboard dictation.";
  }
}
export function transcript(results) {
  return Array.from(results, (result) => result[0]?.transcript.trim())
    .filter(Boolean)
    .join(" ");
}

const words =
  "शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्नासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे"
    .normalize()
    .split(" ");
const numbers = new Map(words.map((w, i) => [w, i]));
for (const [word, n] of Object.entries({
  पांच: 5,
  छः: 6,
  पन्द्रह: 15,
  पचास: 50,
  pachas: 50,
  fifty: 50,
  पच्‍चीस: 25,
}))
  numbers.set(word, n);

function readNumber(tokens) {
  let sum = 0,
    part = null;
  for (const token of tokens) {
    const n = /^\d+$/.test(token) ? Number(token) : numbers.get(token);
    if (n !== undefined) {
      if (part !== null) return;
      part = n;
    } else if (["सौ", "हजार", "हज़ार", "hundred"].includes(token)) {
      sum += (part ?? 1) * (["सौ", "hundred"].includes(token) ? 100 : 1000);
      part = null;
    } else return;
  }
  return sum + (part ?? 0);
}
// Convert complete Hindi number phrases without changing the stored transcript.
export function numberDigits(input) {
  const tokens = input.normalize().split(/\s+/);
  const out = [];
  for (let i = 0; i < tokens.length;) {
    const start = i;
    while (i < tokens.length && readNumber([tokens[i]]) !== undefined) i++;
    if (i === start) {
      out.push(tokens[i++]);
      continue;
    }
    const parts = tokens.slice(start, i);
    const number = readNumber(parts);
    out.push(number === undefined ? parts.join(" ") : String(number));
  }
  return out.join(" ");
}
// Only accept amounts attached to a unit or field label. The artisan checks each change.
export function parseSpeech(input) {
  const text = input
    .normalize()
    .toLowerCase()
    .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 2406)
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/₹/g, " रुपये ")
    .replace(/[,।?!:]/g, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/(\d)(?=[a-z\u0900-\u097f])/g, "$1 ")
    .trim();
  const tokens = text.split(/\s+/);
  const found = {};
  const heavy = /भारी|हेवी|heavy/.test(text);
  const basic = /साधारण|हल्की|बेसिक|basic/.test(text);
  if (heavy !== basic) found.embroidery = heavy ? "Heavy" : "Basic";
  for (let i = 0; i < tokens.length;) {
    const start = i;
    while (i < tokens.length && readNumber([tokens[i]]) !== undefined) i++;
    if (i === start) {
      i++;
      continue;
    }
    const value = readNumber(tokens.slice(start, i));
    if (value === undefined) continue;
    const after = tokens[i] || "";
    const before = tokens.slice(Math.max(0, start - 2), start).join(" ");
    if (/^(कुर्त|कुर्ती|कुरती|कुरति|पीस|piece|kurti|नग)/.test(after))
      found.qty = value;
    else if (
      /^(रुप|rs|rupee)/.test(after) ||
      /डिलीवरी|डिलिवरी|delivery|शिपिंग|भाड़ा|रुपये/.test(before)
    )
      found.fee = value;
    else if (/मात्रा|quantity/.test(before)) found.qty = value;
  }
  return found;
}

export function parseListing(input) {
  const phrase = input
    .normalize()
    .trim()
    .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 2406)
    .replace(/(\d),(?=\d{3})/g, "$1");
  const tokens = phrase
    .replace(/₹/g, " ₹ ")
    .replace(/[।,;:!?]/g, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/(\d)(?=[a-zA-Z\u0900-\u097f])/g, "$1 ")
    .trim()
    .split(/\s+/);
  const label = /^(?:कीमत|क़ीमत|मूल्य|दाम|रेट|प्राइस|price|cost|rate|₹|rs|inr)$/i;
  const currency = /^(?:रुपये|रूपये|रुपए|रुपया|रुपे|रुपएँ|रूपए|rupees?|rs)$/i;
  const candidates = [];
  for (let i = 0; i < tokens.length;) {
    const start = i;
    while (i < tokens.length && readNumber([tokens[i]]) !== undefined) i++;
    if (i === start) {
      i++;
      continue;
    }
    const value = readNumber(tokens.slice(start, i));
    let from = start;
    let to = i;
    while (from > 0 && /^(?:है|हैं|is|का|की|के|सिर्फ|मात्र)$/i.test(tokens[from - 1]))
      from--;
    const labelled = label.test(tokens[from - 1]);
    if (
      !labelled &&
      !currency.test(tokens[i]) &&
      !(start === 0 && i === tokens.length)
    )
      continue;
    if (labelled) {
      while (from > 0 && label.test(tokens[from - 1])) from--;
      if (/^(की|का|जिसकी|इसकी|इसका|जिसका)$/.test(tokens[from - 1])) from--;
      if (tokens[from - 1] === "और") from--;
    } else from = start;
    if (currency.test(tokens[to])) to++;
    while (
      to < tokens.length &&
      /^(प्रति|पीस|है|हैं|मात्र|per|piece|each)$/i.test(tokens[to])
    )
      to++;
    candidates.push({ value, from, to });
  }
  if (candidates.length > 1) return { ambiguous: true };
  if (!candidates.length) {
    if (tokens.some((t) => label.test(t) || currency.test(t)))
      return { invalid: true };
    return { description: phrase };
  }
  const { value, from, to } = candidates[0];
  if (!Number.isInteger(value) || value < 1 || value > 1000000)
    return { invalid: true };
  return {
    description: [...tokens.slice(0, from), ...tokens.slice(to)]
      .join(" ")
      .trim(),
    price: value,
  };
}
