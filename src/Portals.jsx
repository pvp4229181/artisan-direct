import {
  useLanguage,
  SwitchLanguage,
  Listen,
  LanguageProvider,
} from "./Language";
import React, { useState } from "react";
import {
  ArrowRight,
  Flower,
  Play,
  RotateCcw,
  X,
  ShoppingBag,
  Store,
} from "lucide-react";
import {
  initialData,
  transition,
  shipped,
  received,
  money,
  day,
} from "./model";
import { BuyerRequest, Composer } from "./Conversation";
import { sampleRequest } from "./messages";
import { Check, Truck, Languages, ArrowLeft, PackageCheck } from "lucide-react";
import "./tour.css";

export function Brand() {
  const { t, hi } = useLanguage();
  return (
    <a href="#home" className="brand">
      <Flower />
      {t("Artisan Direct")}
    </a>
  );
}
export function Home() {
  const { t, hi } = useLanguage();
  return (
    <>
      <header>
        <div className="wrap top portalTop">
          <Brand />
          <SwitchLanguage />
          <a className="how" href="#demo">
            <Play size={15} fill="currentColor" />
            {t("Guided demo")}
          </a>
        </div>
      </header>
      <main className="wrap landing">
        <Listen
          clip="home"
          text="कारीगर हैं तो कारीगर के नीचे खाता बनाएँ या लॉग इन करें। बिना खाते के डिज़ाइन जोड़ने के लिए नीचे दिए गए लिंक को दबाएँ।"
        />
        <section className="hero">
          <h1>
            {t("Lucknow")} <em>{t("Chikankari")}</em>
          </h1>
          <p>
            {t(
              "Send a request in English. Hear it in Hindi. See the artisan’s reply in English, all in one demo.",
            )}
          </p>
          <a className="start" href="#demo">
            <Play size={16} fill="currentColor" />
            {hi ? "तीन चरणों का डेमो" : "Try the 3-step demo"}
          </a>
        </section>
        <h2>{t("Choose your workspace")}</h2>
        <div className="portals">
          <article>
            <img alt="" src="buyer.webp" />
            <div>
              <h3>{t("Bulk buyer")}</h3>
              <p>
                {t(
                  "Browse designs, request custom quotes and track your orders.",
                )}
              </p>
              <div className="accountActions">
                <a className="primary" href="#buyer/login">
                  {t("Log in")}
                </a>
                <a href="#buyer/signup">{t("Sign up")}</a>
              </div>
            </div>
          </article>
          <article>
            <img alt="" src="artisan.webp" />
            <div>
              <h3>{t("Artisan")}</h3>
              <p>
                {t(
                  "Manage designs, quote in Hindi and dispatch orders in batches.",
                )}
              </p>
              <div className="accountActions">
                <a className="primary" href="#artisan/login">
                  {t("Log in")}
                </a>
                <a href="#artisan/signup">{t("Sign up")}</a>
              </div>
            </div>
          </article>
        </div>
        <p className="caption">
          <a href="#sandbox-artisan/new" className="how">
            {t("Try listing a design by voice without an account")}{" "}
            <ArrowRight size={16} />
          </a>
        </p>
      </main>
    </>
  );
}

function demoRequest() {
  const design = initialData().designs[0];
  return {
    id: "DEMO50",
    design,
    stage: "Requested",
    created: day(),
    request: {
      qty: 50,
      embroidery: "Heavy",
      color: design.color,
      sizes: "Mixed S–XL",
      pin: "208001",
      due: day(21),
      notes: sampleRequest,
    },
  };
}

export function GuidedDemo({ startAtQuote }) {
  const [job, update] = useState(demoRequest);
  const [step, go] = useState(startAtQuote ? 2 : 1);
  const [error, fail] = useState("");
  const [recording, record] = useState(false);
  const [notes, write] = useState(sampleRequest);
  function move(n) {
    fail("");
    record(false);
    go(n);
    window.scrollTo(0, 0);
  }
  function restart() {
    update(demoRequest());
    write(sampleRequest);
    move(1);
  }
  function sendRequest() {
    const order = demoRequest();
    order.request.notes = notes.trim();
    update(order);
    move(2);
  }
  function reply(payload) {
    try {
      const next = transition(job, "artisan", "message", payload);
      const quoted = transition(next, "artisan", "quote", {
        qty: 50,
        embroidery: "Heavy",
        costs: job.design.costs,
        fee: 700,
        method: "Courier",
        dispatch: day(12),
        arrival: day(16),
      });
      update(quoted);
      move(3);
    } catch (e) {
      fail(e.message);
    }
  }
  function track() {
    try {
      let order = transition(job, "buyer", "accept", "12 Sample Lane, 208001");
      order = transition(order, "buyer", "pay", null);
      order = transition(order, "artisan", "confirm", null);
      for (const qty of [30, 20])
        order = transition(order, "artisan", "ship", {
          qty,
          carrier: "Demo Express",
          ref: "AD-" + qty,
          eta: day(16),
        });
      update(order);
      move(4);
    } catch (e) {
      fail(e.message);
    }
  }
  function finish() {
    let order = job;
    for (const batch of order.shipments)
      order = transition(order, "buyer", "receive", batch.ref);
    update(order);
    move(5);
  }
  return (
    <LanguageProvider enabled={step === 2}>
      <Tour
        key={step}
        {...{
          step,
          job,
          error,
          sendRequest,
          reply,
          track,
          finish,
          restart,
          notes,
          write,
          record,
          recording,
          move,
        }}
      />
    </LanguageProvider>
  );
}
function Tour({
  step,
  job,
  error,
  sendRequest,
  reply,
  track,
  finish,
  restart,
  notes,
  write,
  record,
  recording,
  move,
}) {
  const { hi } = useLanguage();
  const artisan = step === 2;
  const role = artisan
    ? hi
      ? "कारीगर · नाज़ स्टूडियो"
      : "Artisan · Naaz Studio"
    : "Buyer · Tara Boutique";
  const title = [
    null,
    "Ask the artisan",
    hi ? "सुनें और जवाब दें" : "Listen and reply",
    "Read the English reply",
    "Track your order",
    "Order delivered",
  ][step];
  const details = [
    null,
    "Send the sample request or edit the message. You’ll switch to the artisan automatically.",
    hi
      ? "अनुरोध सुनें। अपना जवाब बोलें या उदाहरण आज़माएँ। जवाब भेजते ही खरीदार का पेज खुलेगा।"
      : "Speak in Hindi or use the sample. The buyer will see your reply in English.",
    "You’re back as the buyer. Here’s the artisan’s reply and quote.",
    "Payment and dispatch are simulated. Both parcels are ready for you to confirm.",
    "Both parcels have arrived. You’ve completed the buyer and artisan demo.",
  ][step];
  return (
    <>
      <header>
        <div className="wrap top tourTop">
          <Brand />
          <div>
            {artisan && <SwitchLanguage />}
            <a className="how" href="#home">
              <X size={16} />
              {hi ? "डेमो बंद करें" : "Exit demo"}
            </a>
          </div>
        </div>
      </header>
      <main className="walk">
        <div className="walkIntro">
          <span className="eyebrow">
            {hi ? "डेमो · एक ही डिवाइस" : "Guided demo · One device"}
          </span>
          <button className="link" onClick={restart}>
            <RotateCcw size={15} />
            {hi ? "फिर शुरू करें" : "Restart"}
          </button>
        </div>
        <ol className="walkSteps" aria-label="Demo progress">
          {(hi
            ? ["खरीदार का अनुरोध", "कारीगर का जवाब", "खरीदार को मिला"]
            : ["Buyer requests", "Artisan replies", "Buyer reviews"]
          ).map((label, index) => (
            <li
              key={index}
              aria-current={step === index + 1 ? "step" : undefined}
              className={index + 1 < step ? "done" : ""}
            >
              <span>{index + 1 < step ? <Check size={15} /> : index + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        <div className="walkCard">
          <div className="walkPhoto">
            <img
              src={job.design.img}
              alt={hi ? "नूर क्रीम कुर्ती" : "Noor Ivory Kurti"}
            />
            <div>
              <b>{hi ? "नूर क्रीम कुर्ती" : "Noor Ivory Kurti"}</b>
              <span>
                {hi ? "50 पीस · भारी कढ़ाई" : "50 pieces · Heavy embroidery"}
              </span>
              <span>{hi ? "लखनऊ से कानपुर" : "Lucknow to Kanpur"}</span>
            </div>
          </div>
          <div className="walkBody">
            <span className="roleTag">
              {artisan ? <Store size={17} /> : <ShoppingBag size={17} />}
              {role}
            </span>
            <h1
              tabIndex={-1}
              ref={(el) => {
                if (el && document.activeElement === document.body)
                  el.focus({ preventScroll: true });
              }}
            >
              {title}
            </h1>
            <p>{details}</p>
            {step === 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendRequest();
                }}
              >
                <label>
                  Message in English
                  <textarea
                    required
                    maxLength={200}
                    rows={3}
                    value={notes}
                    onChange={(e) => write(e.target.value)}
                  />
                </label>
                <small className="translateHint">
                  <Languages size={16} />
                  The artisan can listen in Hindi. No sign-in needed.
                </small>
                <button
                  type="submit"
                  className="primary"
                  disabled={!notes.trim()}
                >
                  Send request to artisan <ArrowRight size={18} />
                </button>
              </form>
            )}
            {step === 2 && (
              <>
                <BuyerRequest job={job} demo disabled={recording} />
                <div className="walkBill">
                  <span>
                    {hi ? "पहले से तैयार भाव" : "Preset quote"}
                    <small>
                      {hi ? "डिलीवरी ₹700 शामिल" : "Includes ₹700 delivery"}
                    </small>
                  </span>
                  <strong>₹36,700</strong>
                </div>
                <Composer artisan demo onSend={reply} setRecording={record} />
                <button className="backEdit" onClick={() => move(1)}>
                  <ArrowLeft size={14} />
                  {hi ? "अनुरोध बदलें" : "Edit buyer request"}
                </button>
              </>
            )}
            {step === 3 && (
              <>
                <div className="translatedReply">
                  <div className="voiceCaption">
                    <Languages size={16} />
                    Translated from Hindi
                  </div>
                  <p>{job.messages[0].en}</p>
                  <details>
                    <summary>Original Hindi reply</summary>
                    <p lang="hi">{job.messages[0].hi}</p>
                  </details>
                </div>
                <div className="walkBill">
                  <span>
                    Workshop quote<small>50 pieces + ₹700 delivery</small>
                  </span>
                  <strong>{money(job.quote.total)}</strong>
                </div>
                <button className="primary" onClick={track}>
                  Accept & simulate delivery <Truck size={18} />
                </button>
                <small className="hint">
                  Optional demo step. No money or goods change hands.
                </small>
              </>
            )}
            {step >= 4 && (
              <>
                <div className="walkBill">
                  <span>
                    {step === 5 ? "Delivered" : "Dispatched"}
                    <small>Demo Express · Two parcels</small>
                  </span>
                  <strong>
                    {step === 5 ? received(job) : shipped(job)} / 50
                  </strong>
                </div>
                {job.shipments.map((s) => (
                  <div className="parcel" key={s.ref}>
                    <PackageCheck size={20} />
                    {s.qty} pieces · {s.ref}
                    <span>{s.delivered ? "Received" : "Dispatched"}</span>
                  </div>
                ))}
                {step === 4 ? (
                  <button className="primary" onClick={finish}>
                    Confirm both deliveries <Check size={17} />
                  </button>
                ) : (
                  <a className="primary" href="#home">
                    Explore both workspaces <ArrowRight size={17} />
                  </a>
                )}
              </>
            )}
            {error && <small role="alert">{error}</small>}
          </div>
        </div>
      </main>
    </>
  );
}
