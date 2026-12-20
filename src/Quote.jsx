import React, { useState, useEffect, useRef } from "react";
import { Mic, Square, ChevronDown } from "lucide-react";
import { Field, Summary, Submit, useApp } from "./ui";
import { calculate, day, money, deliveryMethods } from "./model";
import { parseSpeech } from "./speech";
import { example } from "./model";

function Voice({ apply }) {
  const [text, setText] = useState("");
  const [feedback, help] = useState("");
  const [recording, record] = useState(false);
  const mic = useRef(null);
  useEffect(() => () => mic.current?.abort(), []);
  function listen() {
    if (recording) {
      mic.current.stop();
      return;
    }
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) {
      help(
        "Voice is unavailable in this browser. Type in Hindi or use the sample.",
      );
      return;
    }
    try {
      const recognition = new Speech();
      mic.current = recognition;
      recognition.lang = "hi-IN";
      recognition.onstart = () => {
        record(true);
        help("Listening in Hindi…");
      };
      recognition.onresult = (event) => {
        setText(event.results[0][0].transcript);
        help("Check the transcript, then apply it.");
      };
      recognition.onerror = () =>
        help(
          "Could not hear a phrase. Check your microphone and connection or try the sample.",
        );
      recognition.onend = () => record(false);
      recognition.start();
    } catch {
      help("Microphone unavailable. Type or try the sample.");
    }
  }
  function populate(value) {
    const parsed = parseSpeech(value);
    apply(parsed);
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
        <h3>Hindi voice input</h3>
        <button type="button" onClick={listen} className="primary">
          {recording ? <Square size={16} /> : <Mic size={17} />}
          {recording ? "Stop" : "बोलें"}
        </button>
      </div>
      <textarea
        lang="hi"
        aria-label="Hindi transcript"
        rows={2}
        value={text}
        placeholder={example}
        onChange={(e) => {
          setText(e.target.value);
          help("");
        }}
      />
      <div className="titleRow">
        <button
          type="button"
          className="link"
          onClick={() => {
            setText(example);
            populate(example);
          }}
        >
          Try sample phrase
        </button>
        <button
          type="button"
          className="outline"
          disabled={!text.trim()}
          onClick={() => populate(text)}
        >
          Apply transcript
        </button>
      </div>
      {feedback && <small role="status">{feedback}</small>}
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
  const { act } = useApp();
  const [draft, set] = useState({
    qty: job.request.qty,
    embroidery: job.request.embroidery,
    costs: job.design.costs,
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
    costs: Object.fromEntries(
      Object.entries(draft.costs).map(([k, v]) => [k, Number(v)]),
    ),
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
        act("quote", terms, "Quote sent to the buyer");
      }}
    >
      <Voice apply={update} />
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
      <details>
        <summary>
          Private workshop rates <ChevronDown size={17} />
        </summary>
        <p>
          Amounts in ₹ per piece unless marked otherwise. Changes apply to this
          quote.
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
          This date is later than the buyer requested.
        </small>
      )}
      <Summary
        items={[
          ["Production and setup", money(production)],
          ["Markup (" + terms.costs.markup + "%)", money(markup)],
          ["Product subtotal", money(subtotal)],
          ["Delivery", money(terms.fee)],
          ["Buyer total", money(total)],
        ]}
      />
      <Submit disabled={subtotal <= 0}>Send quote</Submit>
    </form>
  );
}
