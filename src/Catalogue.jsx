import React, { useState } from "react";
import {
  Heart,
  Search,
  SlidersHorizontal,
  ChevronDown,
  Plus,
  MapPin,
  ArrowUpRight,
  ArrowRight,
  Check,
} from "lucide-react";
import { money, rates, day, calculate } from "./model";
import { Dialog, Field, Empty, Submit, useApp } from "./ui";
const price = (d) =>
  Math.ceil(
    calculate({ qty: 50, embroidery: "Basic", costs: d.costs, fee: 0 })
      .subtotal / 50,
  );

export function Catalogue({ saved }) {
  const { data, artisan, show, modal, navigate, save } = useApp();
  const [search, query] = useState("");
  const [fabric, setFabric] = useState("All fabrics");
  const [sort, order] = useState("Featured");
  const [filter, toggle] = useState(false);
  const [selected, pick] = useState(null);
  const designs = data.designs.filter(
    (d) =>
      (!saved || data.saved.includes(d.id)) &&
      (fabric === "All fabrics" || fabric === d.fabric) &&
      [d.name, d.color, d.motif, d.fabric]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  if (sort !== "Featured")
    designs.sort(
      (a, b) => (price(a) - price(b)) * (sort === "Lowest price" ? 1 : -1),
    );
  function favorite(id) {
    save((current) => ({
      ...current,
      saved: current.saved.includes(id)
        ? current.saved.filter((i) => i !== id)
        : [...current.saved, id],
    }));
  }
  return (
    <>
      {!artisan && !saved && (
        <section className="hero">
          <h1>
            Lucknow <em>Chikankari</em>
          </h1>
          <p>
            Order hand-embroidered kurtis in bulk, directly from the artisans
            who make them.
          </p>
          <button onClick={() => show("guide")}>
            How ordering works <ArrowRight size={17} />
          </button>
        </section>
      )}
      <section className="toolbar">
        <h2>
          {saved
            ? "Saved designs"
            : artisan
              ? "My designs"
              : "Design catalogue"}{" "}
          <small>{designs.length}</small>
        </h2>
        <div className="tools">
          <div className="search">
            <Search size={18} />
            <input
              aria-label="Search designs"
              type="search"
              value={search}
              placeholder="Search designs"
              onChange={(e) => query(e.target.value)}
            />
          </div>
          <button
            className={
              "outline " +
              (fabric !== "All fabrics" || filter ? "selected" : "")
            }
            aria-expanded={filter}
            onClick={() => toggle(!filter)}
          >
            <SlidersHorizontal size={17} />
            Filters{fabric !== "All fabrics" ? " (1)" : ""}
          </button>
          <label className="sort">
            <select
              aria-label="Sort designs"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {["Featured", "Lowest price", "Highest price"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <ChevronDown size={16} />
          </label>
          {artisan && (
            <button className="primary" onClick={() => show("new")}>
              <Plus size={18} />
              List design
            </button>
          )}
        </div>
      </section>
      {filter && (
        <div className="filter">
          {["All fabrics", ...new Set(data.designs.map((d) => d.fabric))].map(
            (f) => (
              <button
                key={f}
                onClick={() => setFabric(f)}
                className={fabric === f ? "primary" : "outline"}
              >
                {fabric === f && <Check size={16} />}
                {f}
              </button>
            ),
          )}
        </div>
      )}
      <div className="grid">
        {designs.map((d) => (
          <article className="tile" key={d.id}>
            <button
              className="product"
              onClick={() => {
                pick(d);
                show("product");
              }}
            >
              <div className="photo">
                <img
                  src={d.img}
                  alt={d.color + " embroidered " + d.fabric + " kurti"}
                />
              </div>
              <div className="titleRow">
                <h3>{d.name}</h3>
                <ArrowUpRight size={20} />
              </div>
              <div className="muted">
                {d.fabric} · {d.motif}
              </div>
              <div className="price">
                <strong>{money(price(d))}</strong> / piece{" "}
                <span>Min. {d.min} pcs</span>
              </div>
            </button>
            {!artisan && (
              <button
                aria-pressed={data.saved.includes(d.id)}
                aria-label={"Save " + d.name}
                className="round save"
                onClick={() => favorite(d.id)}
              >
                <Heart
                  size={19}
                  fill={data.saved.includes(d.id) ? "currentColor" : "none"}
                />
              </button>
            )}
          </article>
        ))}
      </div>
      {designs.length === 0 &&
        (saved && !data.saved.length ? (
          <Empty
            title="Your saved collection"
            text="Tap the heart on a design to keep it here."
            action={() => navigate("catalogue")}
            button="Browse designs"
          />
        ) : (
          <Empty
            title="No matching designs"
            text="Try another fabric or search term."
            action={() => {
              query("");
              setFabric("All fabrics");
            }}
            button="Clear filters"
          />
        ))}
      {modal === "product" && selected && <Request design={selected} />}
      {modal === "new" && <NewDesign />}
    </>
  );
}

function Request({ design }) {
  const { artisan, save, navigate, notify, close } = useApp();
  function submit(e) {
    e.preventDefault();
    const request = Object.fromEntries(new FormData(e.target));
    request.qty = Number(request.qty);
    const id = crypto.randomUUID();
    const job = { id, design, request, stage: "Requested", created: day() };
    save(
      (current) => ({ ...current, jobs: [job, ...current.jobs] }),
      () => {
        navigate("quotes", id);
        notify("Quote request sent to the workshop");
      },
    );
  }
  return (
    <Dialog title={design.name} wide>
      <div className="split">
        <img className="feature" src={design.img} alt={design.name} />
        <div className="padding">
          <div className="location">
            <MapPin size={15} />
            Naaz Studio · Lucknow
          </div>
          <h2>{design.name}</h2>
          <p>
            {design.fabric} · {design.motif} · Minimum {design.min} pieces
          </p>
          <p>
            <b>{money(price(design))} per piece</b> for 50 with basic
            embroidery, before delivery.
          </p>
          {artisan ? (
            <button className="outline" onClick={close}>
              Back to designs
            </button>
          ) : (
            <form onSubmit={submit}>
              <div className="pair">
                <Field
                  name="qty"
                  label="Quantity (pieces)"
                  type="number"
                  min={design.min}
                  max="10000"
                  defaultValue={Math.max(50, design.min)}
                />
                <Field
                  label="Embroidery"
                  name="embroidery"
                  options={["Heavy", "Basic"]}
                />
              </div>
              <div className="pair">
                <Field
                  name="color"
                  label="Colour"
                  maxLength="50"
                  defaultValue={design.color}
                />
                <Field
                  name="sizes"
                  label="Size mix"
                  maxLength="90"
                  defaultValue="Mixed S–XL"
                />
              </div>
              <div className="pair">
                <Field
                  name="pin"
                  label="Delivery PIN code"
                  inputMode="numeric"
                  pattern="[1-9][0-9]{5}"
                  defaultValue="208001"
                />
                <Field
                  name="due"
                  label="Wanted by"
                  type="date"
                  min={day()}
                  defaultValue={day(21)}
                />
              </div>
              <Field
                label="Customisation (optional)"
                name="notes"
                required={false}
                maxLength="200"
                placeholder="e.g. Three-quarter sleeves"
              />
              <Submit>Request bulk quote</Submit>
            </form>
          )}
        </div>
      </div>
    </Dialog>
  );
}
function NewDesign() {
  const { data, save, navigate, notify } = useApp();
  const [img, image] = useState(data.designs[0].img);
  const [error, fail] = useState("");
  function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 900000
    ) {
      fail("Choose a JPG, PNG or WebP under 900 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      image(reader.result);
      fail("");
    };
    reader.onerror = () => fail("Try a different photo.");
    reader.readAsDataURL(file);
  }
  function submit(e) {
    e.preventDefault();
    const { min, cost, ...details } = Object.fromEntries(
      new FormData(e.target),
    );
    const design = {
      ...details,
      min: Number(min),
      id: crypto.randomUUID(),
      img,
      costs: { ...rates, fabric: Number(cost) },
    };
    save(
      (current) => ({ ...current, designs: [design, ...current.designs] }),
      () => {
        navigate("catalogue");
        notify("Design published to the buyer catalogue");
      },
    );
  }
  return (
    <Dialog title="List design">
      <div className="padding">
        <h2>List a design</h2>
        <form onSubmit={submit}>
          <label>Choose a sample or upload a photo</label>
          <div className="samples">
            {data.designs.slice(-6).map((d) => (
              <button
                type="button"
                aria-pressed={d.img === img}
                key={d.id}
                onClick={() => {
                  image(d.img);
                  fail("");
                }}
              >
                <img src={d.img} alt={d.color} />
              </button>
            ))}
          </div>
          <input
            aria-label="Upload design photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={upload}
          />
          {img.startsWith("data:") && (
            <img className="thumbnail" src={img} alt="Uploaded preview" />
          )}
          {error && <span role="alert">{error}</span>}
          <Field
            name="name"
            label="Design name"
            maxLength="55"
            pattern=".*[^ ].*"
            placeholder="e.g. Tara Cotton Kurti"
          />
          <div className="pair">
            <Field
              name="fabric"
              label="Fabric"
              options={["Cotton", "Chanderi", "Mulmul", "Silk"]}
            />
            <Field name="color" label="Colour" maxLength="40" />
          </div>
          <Field
            name="motif"
            label="Embroidery motif"
            maxLength="60"
            defaultValue="Floral jaal"
          />
          <div className="pair">
            <Field
              name="min"
              label="Minimum pieces"
              type="number"
              min="1"
              max="50"
              defaultValue="10"
            />
            <Field
              name="cost"
              label="Fabric cost per piece (₹)"
              type="number"
              min="1"
              max="50000"
              defaultValue="220"
            />
          </div>
          <small>
            The catalogue price uses basic embroidery for 50 pieces. You can
            adjust all rates when quoting.
          </small>
          <Submit disabled={!!error}>Publish design</Submit>
        </form>
      </div>
    </Dialog>
  );
}
