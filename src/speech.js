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
// Only accept amounts attached to a unit or field label. The artisan checks each change.
export function parseSpeech(input) {
  const text = input
    .normalize()
    .toLowerCase()
    .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 2406)
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/₹/g, " रुपये ")
    .replace(/[,।]/g, " ")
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
    if (/^(कुर्त|कुर्ती|पीस|pieces|kurti|नग)/.test(after)) found.qty = value;
    else if (
      /^(रुप|rs|rupee)/.test(after) ||
      /डिलीवरी|डिलिवरी|delivery|शिपिंग|भाड़ा|रुपये/.test(before)
    )
      found.fee = value;
    else if (/मात्रा|quantity/.test(before)) found.qty = value;
  }
  return found;
}
