import { translateMessage } from "./messages";
import { amountClips } from "./recordings";
import { useLanguage, Listen } from "./Language";
import { displayDesign } from "./products";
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
  Trash2,
} from "lucide-react";
import { money, day, calculate, deleteDesign } from "./model";
import { Dialog, Field, Empty, Submit, useApp } from "./ui";
import { NewDesign } from "./NewDesign";
const price = (d) =>
  d.price ??
  Math.ceil(
    calculate({ qty: 50, embroidery: "Basic", costs: d.costs, fee: 0 })
      .subtotal / 50,
  );

export function Catalogue({ saved }) {
  const { t, hi } = useLanguage();
  const { data, artisan, show, modal, navigate, save, guided } = useApp();
  const [search, query] = useState("");
  const [fabric, setFabric] = useState("All fabrics");
  const [sort, order] = useState("Featured");
  const [filter, toggle] = useState(false);
  const [selected, pick] = useState(null);
  const designs = data.designs
    .map((item) => displayDesign(item, hi))
    .filter(
      (d) =>
        (!saved || data.saved.includes(d.id)) &&
        (fabric === "All fabrics" || fabric === d.fabric) &&
        [
          d.name,
          d.color,
          d.motif,
          d.fabric,
          d.description,
          d.studio,
          t(d.name),
          t(d.color),
          t(d.fabric),
          t(d.motif),
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    );
  if (sort !== "Featured")
    designs.sort(
      (a, b) => (price(a) - price(b)) * (sort === "Lowest price" ? 1 : -1),
    );
  function favorite(id) {
    save(
      (current) =>
        current.designs.some((d) => d.id === id)
          ? {
              ...current,
              saved: current.saved.includes(id)
                ? current.saved.filter((i) => i !== id)
                : [...current.saved, id],
            }
          : current,
      null,
      { action: "save", id, payload: !data.saved.includes(id) },
    );
  }
  return (
    <>
      {!artisan && !saved && !guided && (
        <section className="hero">
          <h1>
            {t("Lucknow")}
            <em>{t("Chikankari")}</em>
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
              ? t("My designs")
              : "Design catalogue"}{" "}
          <small>{designs.length}</small>
        </h2>
        <div className="tools">
          <div className="search">
            <Search size={18} />
            <input
              aria-label={t("Search designs")}
              type="search"
              value={search}
              placeholder={t("Search designs")}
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
            {t("Filters")}
            {fabric !== "All fabrics" ? " (1)" : ""}
          </button>
          <label className="sort">
            <select
              aria-label={t("Sort designs")}
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {["Featured", "Lowest price", "Highest price"].map((s) => (
                <option key={s} value={s}>
                  {t(s)}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </label>
          {artisan && (
            <button className="primary" onClick={() => show("new")}>
              <Plus size={18} />
              {t("List design")}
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
                {t(f)}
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
                pick(data.designs.find((item) => item.id === d.id));
                show("product");
              }}
            >
              <div className="photo">
                <img
                  src={d.img}
                  alt={
                    hi
                      ? t(d.name)
                      : d.color + " embroidered " + d.fabric + " kurti"
                  }
                />
              </div>
              <div className="titleRow">
                <h3>{t(d.name)}</h3>
                <ArrowUpRight size={20} />
              </div>
              <div className="muted">
                {d.studio || t(d.fabric)} · {t(d.motif)}
              </div>
              <div className="price">
                <strong>{money(price(d))}</strong> {hi ? "/ पीस" : "/ piece"}{" "}
                <span>{hi ? `कम से कम ${d.min} पीस` : `Min. ${d.min} pcs`}</span>
              </div>
            </button>
            {artisan ? (
              <button
                className="round"
                aria-label={hi ? t(d.name) + " हटाएँ" : "Delete " + d.name}
                title={t("Delete design")}
                onClick={() => {
                  pick(data.designs.find((item) => item.id === d.id));
                  show("delete");
                }}
              >
                <Trash2 size={18} />
              </button>
            ) : (
              !guided && (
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
              )
            )}
          </article>
        ))}
      </div>
      {designs.length === 0 &&
        (!data.designs.length && !saved ? (
          <section className="empty">
            <h2>
              {artisan ? t("List your first design") : "No designs available"}
            </h2>
            <p>
              {artisan
                ? t("Use List design to add a kurti to your catalogue.")
                : "The workshop has no active listings."}
            </p>
            {!artisan && (
              <a className="how" href="#demo">
                Browse sample designs in the guided demo
              </a>
            )}
          </section>
        ) : saved && !data.saved.length ? (
          <Empty
            title="Your saved collection"
            text="Tap the heart on a design to keep it here."
            action={() => navigate("catalogue")}
            button="Browse designs"
          />
        ) : (
          <Empty
            title={t("No matching designs")}
            text="Try another fabric or search term."
            action={() => {
              query("");
              setFabric("All fabrics");
            }}
            button="Clear filters"
          />
        ))}
      {modal === "product" && selected && (
        <Request design={displayDesign(selected, hi)} />
      )}
      {artisan && modal === "new" && <NewDesign />}
      {artisan && modal === "delete" && selected && (
        <DeleteDialog design={displayDesign(selected, hi)} />
      )}
    </>
  );
}

function DeleteDialog({ design }) {
  const { t, hi } = useLanguage();
  const { save, close, notify } = useApp();
  function remove() {
    save(
      (current) => deleteDesign(current, design.id),
      () => {
        close();
        notify("Design deleted from the catalogue");
      },
      { action: "delete", id: design.id },
    );
  }
  return (
    <Dialog title={t("Delete design")}>
      <div className="padding">
        <h2>{t("Delete this design?")}</h2>
        <Listen
          clip="remove"
          text={
            t(design.name) +
            " हटाना चाहते हैं? डिज़ाइन हटाएँ दबाने पर यह सूची से हट जाएगा।"
          }
        />
        <div className="item">
          <img className="thumbnail" src={design.img} alt="" />
          <strong style={{ overflowWrap: "anywhere" }}>{t(design.name)}</strong>
        </div>
        <p>
          {t(
            "This removes the listing from the catalogue and saved designs. Existing quotes and orders keep their details and photo.",
          )}
        </p>
        <div className="tools">
          <button className="outline" onClick={close}>
            {t("Cancel")}
          </button>
          <button className="primary" onClick={remove}>
            <Trash2 size={17} />
            {t("Delete design")}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

function Request({ design }) {
  const { t, hi } = useLanguage();
  const { artisan, save, navigate, notify, close } = useApp();
  const [translating, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (translating) return;
    const form = e.currentTarget;
    const request = Object.fromEntries(new FormData(form));
    request.qty = Number(request.qty);
    if (request.notes.trim()) {
      wait(true);
      const translated = await translateMessage(request.notes, "en", 2000);
      wait(false);
      if (!form.isConnected) return;
      if (translated) request.notesHi = translated;
    }
    const id = crypto.randomUUID();
    const job = { id, request, stage: "Requested", created: day() };
    save(
      (current) => {
        const original = current.designs.find((d) => d.id === design.id);
        if (!original) throw Error("This listing is no longer available.");
        return {
          ...current,
          jobs: [{ ...job, design: original }, ...current.jobs],
        };
      },
      () => {
        navigate("quotes", id);
        notify("Quote request sent to the workshop");
      },
      { action: "request", id: design.id, jobId: id, payload: request },
    );
  }
  return (
    <Dialog title={design.name} wide>
      <div className="split">
        <img className="feature" src={design.img} alt={t(design.name)} />
        <div className="padding">
          <div className="location">
            <MapPin size={15} />
            {design.studio || t("Naaz Studio · Lucknow")}
          </div>
          <h2>{t(design.name)}</h2>
          <Listen
            clip={["product", ...amountClips(price(design))]}
            text={`${t(design.name)}। ${money(price(design))} प्रति पीस। कम से कम ${design.min} पीस।`}
          />
          {design.description && <p>{design.description}</p>}
          <p>
            {t(design.fabric)} · {t(design.motif)} ·{" "}
            {hi ? `कम से कम ${design.min} पीस` : `Minimum ${design.min} pieces`}
          </p>
          <p>
            <b>
              {money(price(design))} {hi ? "प्रति पीस" : "per piece"}
            </b>{" "}
            {hi
              ? design.price
                ? "डिलीवरी खर्च अलग है।"
                : "50 पीस पर हल्की कढ़ाई के साथ, डिलीवरी खर्च अलग है।"
              : design.price
                ? "before delivery."
                : "for 50 with basic embroidery, before delivery."}
          </p>
          {artisan ? (
            <button className="outline" onClick={close}>
              {t("Back to designs")}
            </button>
          ) : (
            <form onSubmit={submit} inert={translating}>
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
                label="Message to artisan (optional)"
                name="notes"
                required={false}
                maxLength="200"
                placeholder="e.g. Please pack each kurti separately."
              />
              <small>The artisan can listen to your request in Hindi.</small>
              <Submit disabled={translating}>
                {translating ? "Translating request…" : "Request bulk quote"}
              </Submit>
            </form>
          )}
        </div>
      </div>
    </Dialog>
  );
}
