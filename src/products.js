// Keep craft names and fabrics stable across speech engines and devices.
const lexicon = {
  चिकन: "Chikankari",
  लखनउ: "Lucknow",
  कुर्ते: "kurta",
  मशीन: "machine",
  "कढ़ा कढी": "embroidered",
  बारीकी: "detailed",
  "नक्शा पैटर्न": "pattern",
  गुलाब: "rose",
  आकर्षक: "elegant",
  रंगीन: "colourful",
  पहनने: "wear",
  आरामदायक: "comfortable",
  "पतली पतला": "thin",
  कपडे: "fabric",
  सुनहले: "golden",
  "चाँदी चांदी": "silver",
  नीलेपन: "blue",
  महिलाओ: "women’s",
  बटन: "buttons",
  लड़की: "girls’",
  "छोटा छोटी": "small",
  "बड़ा बड़ी बड़ा": "large",
  मध्यम: "medium",
  पहनावा: "outfit",
  त्यौहार: "festival",
  कपड़ों: "clothes",
  जोड़ा: "pair",
  "गले गला": "neckline",
  "बाजुओं आस्तीनों स्लीव्स": "sleeves",
  गोल: "round",
  "प्लेन सादा सादी": "plain",
  शानदार: "elegant",
  "गुणवत्ता क्वालिटी": "quality",
  "अच्छी बढ़िया": "high",
  चमकदार: "shiny",
  "कांच काँच": "glass",
  "चूड़ियाँ चूड़ियां": "bangles",
  सजावट: "decoration",
  बैठक: "living room",
  घरेलू: "home",
  सजावटी: "decorative",
  "मुरादाबादी मुरादाबाद": "Moradabad",
  वाराणसी: "Varanasi",
  भदोही: "Bhadohi",
  मिर्जापुर: "Mirzapur",
  आगरा: "Agra",

  "वो इस इसे हैं इसका इसकी उसमें जो हैं अच्छा लगती पहन सकते भी जाती करता होता होती": "",
  "सफेद सफ़ेद सफ़ैद": "white",
  क्रीम: "cream",
  लाल: "red",
  "नीली नीला नीले": "blue",
  गुलाबी: "pink",
  "हरा हरी हरे": "green",
  "पीला पीली पीले": "yellow",
  आसमानी: "sky blue",
  "काला काली काले": "black",
  "सुनहरा सुनहरी सुनहरे गोल्डन": "golden",
  "भूरा भूरी": "brown",
  बैंगनी: "purple",
  नारंगी: "orange",
  "मरून मैरून": "maroon",
  "फिरोज़ी फिरोजी": "turquoise",
  "गहरा गहरे गहरी": "dark",
  "हल्का हल्की हल्के": "light",
  "मुलायम नरम सॉफ्ट": "soft",
  "बारीक महीन": "fine",
  "सुंदर खूबसूरत ख़ूबसूरत": "beautiful",
  "शुद्ध प्योर": "pure",
  भारी: "heavy",
  "खास ख़ास": "special",
  "पारंपरिक परंपरागत": "traditional",
  "लखनऊ लखनवी": "Lucknow",
  "सूती सूति कपास कॉटन काटन": "cotton",
  "रेशम रेशमी सिल्क": "silk",
  मलमल: "mulmul",
  चंदेरी: "Chanderi",
  खादी: "khadi",
  लिनन: "linen",
  "जॉर्जेट जार्जेट": "georgette",
  "शिफॉन शिफोन": "chiffon",
  बनारसी: "Banarasi",
  "चिकनकारी चिकनकढ़ाई": "Chikankari",
  "कढ़ाई कढाई कारीगरी एंब्रॉयडरी": "embroidery",
  "कढ़ी कढ़ा": "embroidered",
  "फूल फूलों फ्लोरल फूलदार": "floral",
  बेल: "vine",
  "पत्ती पत्तियों पत्ते": "leaf",
  "मोतियों मोती": "pearl",
  "धागे धागों धागा": "thread",
  "जरी ज़री": "zari",
  जाल: "lattice",
  "डिजाइन डिज़ाइन": "design",
  काम: "work",
  "बूटे बूटी बूटियों": "motifs",
  "किनारी बॉर्डर": "border",
  "आस्तीन बाजू": "sleeves",
  "पूरी फुल": "full",
  "लंबी लंबा लम्बी": "long",
  "कुर्ती कुरती कुर्तियां कुर्तियाँ": "kurti",
  कुर्ता: "kurta",
  "साड़ी साडी": "saree",
  "दुपट्टा दुपट्टे": "dupatta",
  सूट: "suit",
  सलवार: "salwar",
  लहंगा: "lehenga",
  "पोशाक ड्रेस": "dress",
  शर्ट: "shirt",
  सेट: "set",
  "साइज साइज़": "size",
  बच्चों: "children’s",
  "महिलाओं महिला लड़कियों": "women’s",
  पुरुषों: "men’s",
  शादी: "wedding",
  "गर्मियों गर्मी": "summer",
  "त्योहारों त्योहार": "festive",
  हस्तनिर्मित: "handmade",
  "कपड़ा कपड़े": "fabric",
  "बैग थैला": "bag",
  चादर: "bedsheet",
  लकड़ी: "wooden",
  नक्काशी: "carving",
  पीतल: "brass",
  मिट्टी: "clay",
  "दीया दिया": "lamp",
  खिलौना: "toy",
  फूलदान: "vase",
  कालीन: "carpet",
  जूते: "shoes",
  "चमड़े चमड़ा": "leather",
  और: "and",
  "पर पे जिसमें जिसपर इसमें सहित वाला वाली वाले साथ": "with",
  "यह ये एक है हैं की का के को रंग रंगों में से लिए बहुत गया गई हुई हुआ किया बनी बना बनाया बनाई":
    "",
};
const terms = new Map(
  Object.entries(lexicon).flatMap(([keys, value]) =>
    keys
      .normalize()
      .split(" ")
      .map((key) => [key, value]),
  ),
);
export const hasHindi = (value) => /[\u0900-\u097F]/.test(value);
export function craftEnglish(input) {
  const phrase = input
    .normalize()
    .trim()
    .replace(/हाथ(?:ों)? से (?:बनाई|बनाया|बना|बनी)/g, "हस्तनिर्मित")
    .replace(
      /हाथ(?:ों)? से (?:की गई |किया गया )?(?:कढ़ाई|कढाई)/g,
      "hand embroidery",
    )
    .replace(/हाथ(?:ों)? (?:से|की|का)/g, "hand")
    .replace(/चिकन कारी/g, "चिकनकारी")
    .replace(/चिकन का काम/g, "चिकनकारी")
    .replace(/तीन चौथाई/g, "three-quarter")
    .replace(/[।.,!?]/g, " ");
  if (!hasHindi(input)) return input;
  const words = phrase
    .split(/\s+/)
    .map((word) => terms.get(word) ?? word)
    .filter(Boolean);
  const text = words
    .join(" ")
    .replace(/\bwith(?: with)+\b/g, "with")
    .replace(/^with | with$/g, "")
    .replace(
      /(\S+) (kurti|kurta|saree|dupatta|suit|bag|dress|shirt) (handmade|embroidery|Chikankari|floral|hand|zari|pearl|golden|full|three-quarter|vine)\b/g,
      "$1 $2 with $3",
    )
    .replace(/with handmade/g, "handmade")
    .replace(/^(.*) handmade$/, "Handmade $1")
    .replace(
      /floral (kurti|saree) with embroidery/g,
      "$1 with floral embroidery",
    )
    .replace(/with with/g, "with")
    .trim();
  return text ? text[0].toUpperCase() + text.slice(1) : input;
}
let translator;
export function prepareTranslator() {
  if (!globalThis.Translator?.create) return;
  // Language packs may require a user gesture on their first use.
  translator ??= globalThis.Translator.create({
    sourceLanguage: "hi",
    targetLanguage: "en",
  }).catch(() => {
    translator = null;
    return null;
  });
}
export async function translateProduct(text) {
  const local = craftEnglish(text);
  if (!hasHindi(local)) return local;
  let timer;
  try {
    prepareTranslator();
    if (!translator) return local;
    const result = await Promise.race([
      translator?.then(async (engine) => engine?.translate(text)),
      new Promise((resolve) => {
        timer = setTimeout(resolve, 4500);
      }),
    ]);
    if (result?.trim() && !hasHindi(result)) return result.trim();
  } catch {
    /* Keep the original terms when the device cannot translate them. */
  } finally {
    clearTimeout(timer);
  }
  return local;
}
export function displayDesign(item, hi) {
  if (hi) return item;
  const description =
    item.descriptionEn || (item.description && craftEnglish(item.description));
  const name = item.nameEn || (item.name && craftEnglish(item.name));
  return {
    ...item,
    name,
    description,
    color: item.color && craftEnglish(item.color),
    motif: item.motif && craftEnglish(item.motif),
  };
}
