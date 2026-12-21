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
import { AppContext } from "./ui";
import { Job } from "./Jobs";
import { Catalogue } from "./Catalogue";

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
              "Follow a 50-piece order as both the boutique buyer and the artisan, from the first quote to delivery.",
            )}
          </p>
          <a className="start" href="#demo">
            <Play size={16} fill="currentColor" />
            {t("Start guided demo")}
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

function nextStep(job) {
  if (!job)
    return [
      1,
      false,
      "Choose a design",
      "Open Noor Ivory Kurti and request a bulk quote for 50 pieces.",
    ];
  switch (job.stage) {
    case "Requested":
      return [
        2,
        true,
        "Prepare the quote",
        "Speak in Hindi or select Try sample phrase. Review the rates and send your quote.",
      ];
    case "Quoted":
      return [
        3,
        false,
        "Review the workshop’s offer",
        "Check the price and dates, then accept the quote to place your order.",
      ];
    case "Payment due":
      return [
        4,
        false,
        "Pay the artisan directly",
        "Simulate payment to Naaz Studio. This demo uses no real money.",
      ];
    case "Payment sent":
      return [
        5,
        true,
        "Confirm the payment",
        "Tara Boutique has marked the payment as sent. Confirm receipt to begin production.",
      ];
    default: {
      const pickup = job.quote.method === "Buyer pickup";
      if (received(job) === job.quote.qty)
        return [
          7,
          false,
          "Demo complete",
          "You handled both sides of the order. All " +
            job.quote.qty +
            " pieces were " +
            (pickup ? "collected" : "received") +
            " for " +
            money(job.quote.total) +
            ".",
        ];
      const left = job.quote.qty - shipped(job);
      if (left > 0)
        return [
          6,
          true,
          pickup ? "Record pickup" : "Dispatch the order",
          left +
            " pieces remaining. " +
            (pickup
              ? "Record each batch as collected."
              : "Record each shipment. Use the prefilled quantities to try a split delivery."),
        ];
      return [
        7,
        false,
        "Confirm each delivery",
        "Review the tracking details and confirm receipt for each shipment.",
      ];
    }
  }
}
export function GuidedDemo({ startAtQuote }) {
  const [data, setData] = useState(() => {
    const demo = initialData();
    if (startAtQuote) {
      const design = demo.designs[0];
      demo.jobs.push({
        id: crypto.randomUUID(),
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
        },
      });
    }
    return demo;
  });
  const [modal, show] = useState(null);
  const [error, notify] = useState("");
  const job = data.jobs[0];
  const [step, artisan, title, instruction] = nextStep(job);
  const done = job?.shipments && received(job) === job.quote.qty;
  const close = () => {
    show(null);
    notify("");
  };
  function navigate() {
    close();
    window.scrollTo(0, 0);
  }
  function save(update, after) {
    try {
      setData(update(data));
      after?.();
    } catch (e) {
      notify(e.message);
    }
  }
  function act(action, payload) {
    save(
      (current) => ({
        ...current,
        jobs: [transition(job, artisan ? "artisan" : "buyer", action, payload)],
      }),
      navigate,
    );
  }
  function restart() {
    setData(initialData());
    navigate();
  }
  return (
    <LanguageProvider enabled={artisan}>
      <AppContext.Provider
        value={{
          data,
          modal,
          show,
          close,
          artisan,
          navigate,
          notify,
          save,
          act,
          error,
          guided: true,
        }}
      >
        <GuidedContent
          {...{ artisan, step, title, instruction, done, restart, error, job }}
        />
      </AppContext.Provider>
    </LanguageProvider>
  );
}
function GuidedContent({
  artisan,
  step,
  title,
  instruction,
  done,
  restart,
  error,
  job,
}) {
  const { t, hi } = useLanguage();
  return (
    <>
      <header>
        <div className="wrap top portalTop">
          <Brand />
          {artisan && <SwitchLanguage />}
          <a className="how" href="#home">
            <X size={17} />
            {t("Exit demo")}
          </a>
        </div>
      </header>
      <main className="wrap tour">
        <section className="prompt" aria-live="polite">
          <div className="stepLine">
            <span>
              {artisan ? <Store size={17} /> : <ShoppingBag size={17} />}
              {t(
                artisan
                  ? "Artisan · Naaz Studio"
                  : "Bulk buyer · Tara Boutique",
              )}
            </span>
            <span>{hi ? `चरण ${step} / 7` : `Step ${step} of 7`}</span>
          </div>
          <progress value={step} max="7" aria-label={t("Demo progress")} />
          <h2>{t(title)}</h2>
          <p>
            {hi && step === 6
              ? `${job.quote.qty - shipped(job)} पीस बचे हैं। हर बार दिए गए पीस अलग से दर्ज करें।`
              : t(instruction)}
          </p>
          {done && (
            <div className="tools">
              <button className="primary" onClick={restart}>
                <RotateCcw size={16} />
                Replay demo
              </button>
              <a href="#home" className="how">
                Explore workspaces <ArrowRight size={16} />
              </a>
            </div>
          )}
        </section>
        {error && <p role="status">{t(error)}</p>}
        {job ? (
          <Job key={job.stage + String(artisan)} job={job} />
        ) : (
          <Catalogue saved={false} />
        )}
      </main>
      <footer className="wrap">
        <span>{t("Guided demo · Sample data only")}</span>
        <button onClick={restart}>
          <RotateCcw size={16} />
          {t("Restart demo")}
        </button>
      </footer>
    </>
  );
}
