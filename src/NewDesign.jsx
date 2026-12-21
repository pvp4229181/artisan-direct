import { amountClips } from "./recordings";
import { useLanguage, Listen } from "./Language";
import { translateProduct, hasHindi, craftEnglish } from "./products";
import React, { useRef, useState } from "react";
import { ImagePlus, ChevronDown } from "lucide-react";
import { Voice } from "./Quote";
import { parseListing } from "./speech";
import { Dialog, Field, Submit, useApp } from "./ui";
import { initialData } from "./model";
const samples = initialData().designs;

async function photoForListing(file) {
  if (!file.type.startsWith("image/") || file.size > 20_000_000)
    throw Error("Choose an image up to 20 MB.");
  const photo = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(1, 1200 / Math.max(photo.height, photo.width));
    canvas.width = Math.max(1, Math.round(photo.width * scale));
    canvas.height = Math.max(1, Math.round(photo.height * scale));
    canvas.getContext("2d").drawImage(photo, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.86, 0.7, 0.5]) {
      const result = canvas.toDataURL("image/webp", quality);
      if (result.startsWith("data:image/webp") && result.length <= 680000)
        return result;
    }
    throw Error("Choose a smaller photo or use Chrome.");
  } finally {
    photo.close();
  }
}

function fabricOf(text) {
  if (/कॉटन|सूती|सूति|cotton/i.test(text)) return "Cotton";
  if (/सिल्क|रेशम|silk/i.test(text)) return "Silk";
  if (/मलमल|mulmul/i.test(text)) return "Mulmul";
  if (/चंदेरी|chanderi/i.test(text)) return "Chanderi";
  return "Unspecified";
}

export function NewDesign() {
  const { t, hi } = useLanguage();
  const { account, save, navigate, notify, busy: saving } = useApp();
  const { speak, auto } = useLanguage();
  const [translating, setTranslating] = useState(false);
  const [image, setImage] = useState("");
  const [loading, load] = useState(false);
  const [error, fail] = useState("");
  const [busy, setBusy] = useState("");
  const [description, describe] = useState("");
  const [price, charge] = useState("");
  const [title, name] = useState("");
  const [fabric, setFabric] = useState("");
  const uploadId = useRef(0);
  const autoTitle = description
    .trim()
    .split(/[,।.]/)[0]
    .split(/\s+/)
    .slice(0, 7)
    .join(" ")
    .slice(0, 65);
  function choose(src) {
    uploadId.current++;
    load(false);
    fail("");
    setImage(src);
  }
  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    const id = ++uploadId.current;
    fail("");
    load(true);
    setImage("");
    try {
      const src = await photoForListing(file);
      if (uploadId.current === id) choose(src);
    } catch (e) {
      if (uploadId.current === id) {
        load(false);
        fail(
          e.name === "InvalidStateError"
            ? "This image could not be opened. Try JPEG or PNG."
            : e.message,
        );
      }
    }
  }
  function fill(parsed) {
    if (parsed.invalid) {
      charge("");
      return "Please repeat the price in whole rupees, for example “आठ सौ पचास रुपये”.";
    }
    if (parsed.ambiguous) {
      charge("");
      return "Several prices heard. Say one price per piece, for example “आठ सौ पचास रुपये”.";
    }
    if (parsed.description) describe(parsed.description.slice(0, 600));
    if (parsed.price) charge(String(parsed.price));
    else if (!price)
      return "Description captured. Tap बोलें again and say the price in rupees.";
    if (!parsed.description && !description)
      return "Price captured. Tap बोलें again to describe the product.";
    return "Review the description and price below. You can speak again to correct them.";
  }
  function populate(text) {
    const parsed = parseListing(text);
    const feedback = fill(parsed);
    const heard = [
      parsed.description,
      parsed.price && parsed.price + " रुपये प्रति पीस",
    ]
      .filter(Boolean)
      .join("। ");
    if (auto) {
      const amount =
        parsed.invalid || parsed.ambiguous ? null : parsed.price || price;
      speak((heard ? heard + "। " : "") + t(feedback), [
        ...amountClips(amount),
        !amount
          ? "repeat"
          : !parsed.description && !description
            ? "describe"
            : "review",
      ]);
    }
    return feedback;
  }
  async function submit(e) {
    e.preventDefault();
    if (
      !image ||
      !description.trim() ||
      !price ||
      busy ||
      saving ||
      translating ||
      loading
    )
      return;
    const form = new FormData(e.target);
    const design = {
      id: crypto.randomUUID(),
      name: title.trim() || autoTitle || "Chikankari kurti",
      description: description.trim(),
      price: Number(price),
      img: image,
      fabric: fabric || fabricOf(description),
      color: form.get("color").trim() || "As pictured",
      motif: form.get("motif").trim() || "Chikankari",
      min: Number(form.get("min")),
    };
    if (hasHindi(design.description + design.name)) {
      setTranslating(true);
      try {
        const translated = await translateProduct(design.description);
        design.descriptionEn = translated.slice(0, 1200);
        design.nameEn = (
          title.trim()
            ? await translateProduct(design.name)
            : translated.split(/\s+/).slice(0, 10).join(" ")
        ).slice(0, 160);
      } finally {
        setTranslating(false);
      }
    }
    save(
      (current) => ({ ...current, designs: [design, ...current.designs] }),
      () => {
        navigate("catalogue");
        notify("Design published to the buyer catalogue");
      },
      { action: "list", id: design.id, payload: design },
    );
  }
  return (
    <Dialog title={t("List a design")} wide>
      <div className="padding listing">
        <h2>{t("List a design")}</h2>
        <Listen
          clip={
            description || price
              ? [
                  ...amountClips(price),
                  !price ? "repeat" : !description ? "describe" : "review",
                ]
              : "listing"
          }
          text={
            description || price
              ? [
                  description,
                  price && price + " रुपये प्रति पीस",
                  "जानकारी सही है तो डिज़ाइन प्रकाशित करें दबाएँ। बदलाव के लिए फिर बोलें।",
                ]
                  .filter(Boolean)
                  .join("। ")
              : "उत्पाद की फ़ोटो चुनें। बोलें दबाकर बताएं कि आपने क्या बनाया है और एक पीस का दाम कितना है। जैसे, सफेद सूती कुर्ती पर फूलों की चिकनकारी, कीमत आठ सौ पचास रुपये।"
          }
        />
        <form onSubmit={submit} inert={translating || saving}>
          <div className="listingLayout">
            <div>
              <label className="uploadPhoto">
                {image ? (
                  <img src={image} alt={t("Selected product")} />
                ) : (
                  <ImagePlus size={38} />
                )}
                <span>
                  {t(
                    loading
                      ? "Preparing photo…"
                      : image
                        ? "Change photo"
                        : "Add a product photo",
                  )}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={upload}
                  aria-label={t("Upload design photo")}
                />
              </label>
              {error && <small role="alert">{t(error)}</small>}
              <p>{t("Or choose a sample image")}</p>
              <div className="samples">
                {samples.map((d) => (
                  <button
                    key={d.id}
                    aria-pressed={image === d.img}
                    type="button"
                    onClick={() => choose(d.img)}
                  >
                    <img src={d.img} alt={t(d.color)} />
                  </button>
                ))}
              </div>
              <p>
                {t(
                  account
                    ? "Your photo, workshop name and listing will be visible to buyers."
                    : "Guest listing · Only visible in this browser.",
                )}
              </p>
            </div>
            <div className="listingFields">
              <p lang="hi">
                फ़ोटो चुनें और बोलें, “सफेद सूती कुर्ती पर फूलों की चिकनकारी, कीमत आठ सौ
                पचास रुपये।”
              </p>
              <Voice apply={populate} busy={busy} setBusy={setBusy} listing />
              <label>
                {t("Product description")}
                <textarea
                  required
                  rows={2}
                  value={description}
                  maxLength={600}
                  onChange={(e) => describe(e.target.value)}
                  placeholder={t("Speak to fill the description")}
                />
              </label>
              <div className="pair">
                <Field
                  label="Price per piece (₹)"
                  type="number"
                  value={price}
                  min="1"
                  max="1000000"
                  placeholder={t("Say a price")}
                  onChange={(e) => charge(e.target.value)}
                />
                <Field
                  label="Minimum pieces"
                  name="min"
                  type="number"
                  min="1"
                  max="10000"
                  defaultValue="10"
                />
              </div>
              <details>
                <summary>
                  {t("Optional design details")}
                  <ChevronDown size={17} />
                </summary>
                <Field
                  label="Design name"
                  required={false}
                  maxLength="65"
                  value={title}
                  onChange={(e) => name(e.target.value)}
                  placeholder={autoTitle || t("From description")}
                />
                <div className="pair">
                  <Field
                    label="Fabric"
                    options={[
                      ...new Set([
                        fabricOf(description),
                        "Cotton",
                        "Chanderi",
                        "Mulmul",
                        "Silk",
                        "Unspecified",
                      ]),
                    ]}
                    value={fabric || fabricOf(description)}
                    onChange={(e) => setFabric(e.target.value)}
                  />
                  <Field
                    label="Colour"
                    name="color"
                    required={false}
                    placeholder={t("As pictured")}
                    maxLength="40"
                  />
                </div>
                <Field
                  name="motif"
                  label="Embroidery motif"
                  required={false}
                  placeholder={t("Chikankari")}
                  maxLength="60"
                />
              </details>
              {hasHindi(description) && (
                <small className="translationNotice">
                  {translating
                    ? hi
                      ? "अंग्रेज़ी में अनुवाद हो रहा है…"
                      : "Translating…"
                    : hasHindi(craftEnglish(description))
                      ? hi
                        ? "खरीदार के लिए अंग्रेज़ी अनुवाद की कोशिश होगी। कुछ शब्द हिन्दी में रह सकते हैं।"
                        : "Some words may stay in Hindi if your device cannot translate them."
                      : hi
                        ? "खरीदार को यह जानकारी अंग्रेज़ी में दिखेगी।"
                        : "Buyers will see this in English."}
                </small>
              )}
              <Submit
                disabled={
                  !!busy ||
                  translating ||
                  loading ||
                  !image ||
                  !price ||
                  !description.trim()
                }
              >
                {t("Publish design")}
              </Submit>
            </div>
          </div>
        </form>
      </div>
    </Dialog>
  );
}
