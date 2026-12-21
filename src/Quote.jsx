import { useLanguage, Listen } from "./Language";
import React, { useState, useEffect, useRef } from "react";
import { Mic, Square, ChevronDown } from "lucide-react";
import { Field, Summary, Submit, useApp } from "./ui";
import { calculate, day, money, deliveryMethods, example } from "./model";
import { parseSpeech, speechError, transcript } from "./speech";

const listingExample = "सफेद सूती कुर्ती पर फूलों की चिकनकारी, कीमत आठ सौ पचास रुपये";
function VoiceHelp({ listing }) {
  const { t, hi } = useLanguage();
  const { account } = useApp();
  const [hint, setHint] = useState("");
  async function copyLink() {
    const url = new URL(
      listing
        ? account
          ? "#artisan/new"
          : "#sandbox-artisan/new"
        : "#demo/quote",
      location.href,
    ).href;
    try {
      await navigator.clipboard.writeText(url);
      setHint("Paste the link into Chrome to open Artisan Direct.");
    } catch {
      setHint((hi ? "क्रोम में खोलें " : "Open this demo in Chrome: ") + url);
    }
  }
  return (
    <details>
      <summary>
        {t("Voice not working?")}
        <ChevronDown size={17} />
      </summary>
      <small>
        {t(
          "In-app browsers can limit speech recognition. Open the demo directly in Chrome and allow microphone access.",
        )}
      </small>
      <button className="link" type="button" onClick={copyLink}>
        {t("Copy link for Chrome")}
      </button>
      {hint && <small role="status">{t(hint)}</small>}
      <small>
        {t(
          "Or dictate in Hindi with your keyboard microphone in the text box, then select Apply transcript.",
        )}
      </small>
    </details>
  );
}

export function useDictation({ busy, setBusy, setText, help, populate }) {
  const { t, speak, stop, auto } = useLanguage();
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = useRef(null);
  const timer = useRef(null);
  useEffect(
    () => () => {
      const active = mic.current;
      clearTimeout(timer.current);
      mic.current = null;
      active?.abort();
    },
    [],
  );
  function listen() {
    if (mic.current) {
      if (busy === "starting") {
        mic.current.abort();
      } else {
        mic.current.stop();
        help("Finishing transcription…");
      }
      return;
    }
    stop();
    try {
      const recognition = new Speech();
      mic.current = recognition;
      recognition.lang = "hi-IN";
      recognition.interimResults = true;
      let phrase = "";
      function finish(error) {
        if (mic.current !== recognition) return;
        clearTimeout(timer.current);
        mic.current = null;
        setBusy("");
        if (error) {
          help(speechError(error));
          if (auto) speak(t(speechError(error)), "retry");
        } else if (phrase) populate(phrase);
        else {
          help(speechError("no-speech"));
          if (auto) speak(t(speechError("no-speech")), "retry");
        }
      }
      recognition.onstart = () => {
        if (mic.current !== recognition) return;
        clearTimeout(timer.current);
        setBusy("listening");
        help("Listening in Hindi… Speak clearly, then pause.");
      };
      recognition.onresult = (event) => {
        if (mic.current !== recognition) return;
        phrase = transcript(event.results);
        if (phrase) setText(phrase);
      };
      recognition.onerror = (event) => finish(event.error);
      recognition.onnomatch = () => finish("no-speech");
      recognition.onend = () => finish();
      setBusy("starting");
      help("Starting microphone… Allow access if your browser asks.");
      timer.current = setTimeout(() => {
        finish("timeout");
        recognition.abort();
      }, 15000);
      recognition.start();
    } catch (error) {
      clearTimeout(timer.current);
      mic.current = null;
      setBusy("");
      help(speechError(error.name));
    }
  }
  return { Speech, listen };
}
export function Voice({ apply, busy, setBusy, listing = false }) {
  const { t, hi } = useLanguage();
  const { speak, stop, auto } = useLanguage();
  const [text, setText] = useState("");
  const [feedback, help] = useState("");
  const { Speech, listen } = useDictation({
    busy,
    setBusy,
    setText,
    help,
    populate,
  });
  function populate(value) {
    if (listing) {
      help(apply(value));
      return;
    }
    const parsed = parseSpeech(value);
    apply(parsed);
    if (hi) {
      const summary = [
        parsed.qty != null && parsed.qty + " पीस",
        parsed.embroidery && t(parsed.embroidery) + " कढ़ाई",
        parsed.fee != null && "डिलीवरी खर्च " + parsed.fee + " रुपये",
      ].filter(Boolean);
      const message = summary.length
        ? summary.join("। ") + "। भाव भेजने से पहले जाँच लें।"
        : t("No matching fields. Try the sample or enter the values below.");
      help(message);
      if (auto) speak(message, summary.length ? "quoteReview" : "retry");
      return;
    }
    const names = Object.keys(parsed).map(
      (k) =>
        ({ qty: "quantity", fee: "delivery charge", embroidery: "embroidery" })[
          k
        ],
    );
    help(
      names.length
        ? "Review " +
            names.join(", ") +
            ". Other fields keep their previous values."
        : "No matching fields. Try the sample or enter the values below.",
    );
  }
  return (
    <section className="voice">
      <div className="titleRow">
        <h3>{t("Hindi voice input")}</h3>
        {Speech && (
          <button type="button" onClick={listen} className="primary">
            {busy ? <Square size={16} /> : <Mic size={17} />}
            {t(busy === "starting" ? "Cancel" : busy ? "Stop" : "बोलें")}
          </button>
        )}
      </div>
      {!Speech && <small>{t(speechError("unsupported"))}</small>}
      <small role="status">
        {t(
          feedback ||
            (Speech
              ? "Tap बोलें and speak in Hindi. Check the filled fields before sending."
              : ""),
        )}
      </small>
      <textarea
        readOnly={!!busy}
        lang="hi"
        aria-label={t("Hindi transcript")}
        rows={2}
        value={text}
        placeholder={listing ? listingExample : example}
        onChange={(e) => {
          setText(e.target.value);
          help("");
        }}
      />
      <div className="titleRow">
        <button
          type="button"
          className="link"
          disabled={!!busy}
          onClick={() => {
            const phrase = listing ? listingExample : example;
            setText(phrase);
            populate(phrase);
          }}
        >
          {t("Try sample phrase")}
        </button>
        <button
          type="button"
          className="outline"
          disabled={!!busy || !text.trim()}
          onClick={() => populate(text)}
        >
          {t("Apply transcript")}
        </button>
      </div>
      <VoiceHelp listing={listing} />
    </section>
  );
}
const rateNames = {
  fabric: "Fabric",
  basic: "Basic labour",
  heavy: "Heavy labour",
  finishing: "Finishing",
  packaging: "Packaging",
  setup: "Setup per order",
  markup: "Markup (%)",
};
export function Quote({ job }) {
  const { t, hi } = useLanguage();
  const { act } = useApp();
  const [busy, setBusy] = useState("");
  const [draft, set] = useState({
    qty: job.request.qty,
    embroidery: job.request.embroidery,
    ...(job.design.price
      ? { unitPrice: job.design.price }
      : { costs: job.design.costs }),
    method: "Courier",
    fee: 0,
    dispatch: day(12),
    arrival: day(16),
    ...job.previousTerms,
  });
  const pickup = draft.method === "Buyer pickup";
  const terms = {
    ...draft,
    qty: Number(draft.qty),
    fee: pickup ? 0 : Number(draft.fee),
    arrival: pickup ? draft.dispatch : draft.arrival,
    ...(job.design.price
      ? { unitPrice: Number(draft.unitPrice) }
      : {
          costs: Object.fromEntries(
            Object.entries(draft.costs).map(([k, v]) => [k, Number(v)]),
          ),
        }),
  };
  const { production, markup, subtotal, total } = calculate(terms);
  function update(values) {
    set((old) => ({ ...old, ...values }));
  }
  function field(name) {
    return {
      value: draft[name],
      onChange: (e) => update({ [name]: e.target.value }),
    };
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) act("quote", terms, "Quote sent to the buyer");
      }}
    >
      <Voice apply={update} busy={busy} setBusy={setBusy} />
      <div className="pair">
        <Field
          label="Quantity"
          type="number"
          min={job.design.min}
          max="10000"
          {...field("qty")}
        />
        <Field
          label="Embroidery"
          options={["Basic", "Heavy"]}
          {...field("embroidery")}
        />
      </div>
      {job.design.price ? (
        <Field
          label="Selling price per piece (₹)"
          type="number"
          min="1"
          max="1000000"
          {...field("unitPrice")}
        />
      ) : (
        <details>
          <summary>
            {t("Private workshop rates")}
            <ChevronDown size={17} />
          </summary>
          <p>
            {t(
              "Amounts in ₹ per piece unless marked otherwise. Changes apply to this quote.",
            )}
          </p>
          <div className="pair">
            {Object.entries(rateNames).map(([k, label]) => (
              <Field
                key={k}
                label={label}
                type="number"
                min="0"
                max={k === "markup" ? 100 : 50000}
                value={draft.costs[k]}
                onChange={(e) =>
                  update({ costs: { ...draft.costs, [k]: e.target.value } })
                }
              />
            ))}
          </div>
        </details>
      )}
      <div className="pair">
        <Field
          label="Delivery method"
          options={deliveryMethods}
          {...field("method")}
        />
        {!pickup && (
          <Field
            label="Delivery charge (₹)"
            type="number"
            min="0"
            max="100000"
            {...field("fee")}
          />
        )}
      </div>
      <div className="pair">
        <Field
          label={pickup ? "Ready for pickup" : "Dispatch"}
          type="date"
          min={day()}
          {...field("dispatch")}
        />
        {!pickup && (
          <Field
            label="Estimated arrival"
            type="date"
            min={draft.dispatch}
            {...field("arrival")}
          />
        )}
      </div>
      {terms.arrival > job.request.due && (
        <small className="warning">
          {t("This date is later than the buyer requested.")}
        </small>
      )}
      <Summary
        items={[
          ...(job.design.price
            ? []
            : [
                ["Production and setup", money(production)],
                [t("Markup") + " (" + terms.costs.markup + "%)", money(markup)],
              ]),
          ["Product subtotal", money(subtotal)],
          ["Delivery", money(terms.fee)],
          ["Buyer total", money(total)],
        ]}
      />
      <Submit disabled={!!busy || subtotal <= 0}>{t("Send quote")}</Submit>
    </form>
  );
}
