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
  const { account, save, navigate, notify, busy: saving } = useApp();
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
  function populate(text) {
    const parsed = parseListing(text);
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
  function submit(e) {
    e.preventDefault();
    if (!image || !description.trim() || !price || busy || saving || loading)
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
    <Dialog title="List a design" wide>
      <div className="padding listing">
        <h2>List a design</h2>
        <form onSubmit={submit}>
          <div className="listingLayout">
            <div>
              <label className="uploadPhoto">
                {image ? (
                  <img src={image} alt="Selected product" />
                ) : (
                  <ImagePlus size={38} />
                )}
                <span>
                  {loading
                    ? "Preparing photo…"
                    : image
                      ? "Change photo"
                      : "Add a product photo"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={upload}
                  aria-label="Upload design photo"
                />
              </label>
              {error && <small role="alert">{error}</small>}
              <p>Or choose a sample image</p>
              <div className="samples">
                {samples.map((d) => (
                  <button
                    key={d.id}
                    aria-pressed={image === d.img}
                    type="button"
                    onClick={() => choose(d.img)}
                  >
                    <img src={d.img} alt={d.color} />
                  </button>
                ))}
              </div>
              <p>
                {account
                  ? "Your photo, workshop name and listing will be visible to buyers."
                  : "Guest listing · Only visible in this browser."}
              </p>
            </div>
            <div className="listingFields">
              <p lang="hi">
                फ़ोटो चुनें और बोलें, “सफेद सूती कुर्ती पर फूलों की चिकनकारी, कीमत आठ सौ
                पचास रुपये।”
              </p>
              <Voice apply={populate} busy={busy} setBusy={setBusy} listing />
              <label>
                Product description
                <textarea
                  required
                  rows={2}
                  value={description}
                  maxLength={600}
                  onChange={(e) => describe(e.target.value)}
                  placeholder="Speak to fill the description"
                />
              </label>
              <div className="pair">
                <Field
                  label="Price per piece (₹)"
                  type="number"
                  value={price}
                  min="1"
                  max="1000000"
                  placeholder="Say a price"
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
                  Optional design details <ChevronDown size={17} />
                </summary>
                <Field
                  label="Design name"
                  required={false}
                  maxLength="65"
                  value={title}
                  onChange={(e) => name(e.target.value)}
                  placeholder={autoTitle || "From description"}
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
                    placeholder="As pictured"
                    maxLength="40"
                  />
                </div>
                <Field
                  name="motif"
                  label="Embroidery motif"
                  required={false}
                  placeholder="Chikankari"
                  maxLength="60"
                />
              </details>
              <Submit
                disabled={
                  !!busy || loading || !image || !price || !description.trim()
                }
              >
                Publish design
              </Submit>
            </div>
          </div>
        </form>
      </div>
    </Dialog>
  );
}
