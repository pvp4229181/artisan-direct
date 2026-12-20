import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Heart,
  Store,
  ShoppingBag,
  Flower,
  Check,
  RotateCcw,
  ChevronLeft,
  ClipboardList,
  Truck,
  Mic,
} from "lucide-react";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/eb-garamond/latin-500.css";
import "@fontsource/eb-garamond/latin-500-italic.css";
import "./style.css";
import { AppContext, Dialog } from "./ui";
import { initialData, transition } from "./model";
import { Catalogue } from "./Catalogue";
import { JobList, Job } from "./Jobs";

const storage = "artisan-direct-demo-v1";
function read() {
  const data = JSON.parse(localStorage.getItem(storage)) || initialData();
  for (const job of data.jobs) {
    if (!job.design.img) {
      job.design.img =
        data.designs.find((d) => d.id === job.design.id)?.img ??
        data.orderPhotos?.[job.design.id];
    }
  }
  return data;
}
function serialize(data) {
  // Store each uploaded photo once, even when a buyer repeats an order.
  const jobs = data.jobs.map((job) => ({
    ...job,
    design: { ...job.design, img: null },
  }));
  return JSON.stringify({ ...data, jobs });
}
function App() {
  const [data, setData] = useState(read);
  const [role, setRole] = useState("buyer");
  const [page, setPage] = useState("catalogue");
  const [active, setActive] = useState(null);
  const [modal, show] = useState(null);
  const [message, notify] = useState("");
  const [error, fail] = useState("");
  const artisan = role === "artisan";
  const job = data.jobs.find((j) => j.id === active);
  const close = () => {
    show(null);
    fail("");
  };
  function navigate(next, id = null) {
    close();
    setPage(next);
    setActive(id);
    window.scrollTo(0, 0);
  }
  function changeRole(next) {
    if (next === role) return;
    notify("");
    setRole(next);
    navigate(page === "saved" ? "catalogue" : page, active);
  }
  useEffect(() => {
    function sync(e) {
      if (e.key === storage) {
        setData(read());
        close();
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (message || error) {
      const timer = setTimeout(() => {
        notify("");
        fail("");
      }, 4800);
      return () => clearTimeout(timer);
    }
  }, [message, error]);
  async function save(update, after) {
    function commit() {
      const next = update(read());
      localStorage.setItem(storage, serialize(next));
      setData(next);
      fail("");
      after?.();
    }
    try {
      if (navigator.locks) await navigator.locks.request(storage, commit);
      else commit();
    } catch (e) {
      fail(
        e.name === "QuotaExceededError"
          ? "Browser storage full. Try a smaller image or reset the demo."
          : e.message,
      );
    }
  }
  function act(action, payload, notice) {
    save(
      (current) => {
        const latest = current.jobs.find((j) => j.id === job.id);
        if (!latest || JSON.stringify(latest) !== JSON.stringify(job))
          throw Error(
            "Order updated in another tab. Review the latest details.",
          );
        const updated = transition(latest, role, action, payload);
        return {
          ...current,
          jobs: current.jobs.map((j) => (j.id === job.id ? updated : j)),
        };
      },
      () => {
        navigate(action === "accept" ? "orders" : page, active);
        notify(notice);
      },
    );
  }
  const tabs = {
    catalogue: artisan ? "My designs" : "Catalogue",
    quotes: artisan ? "Requests" : "My quotes",
    orders: artisan ? "Orders" : "My orders",
  };
  const pending = data.jobs.filter(
    (j) => j.stage === (artisan ? "Requested" : "Quoted"),
  ).length;
  return (
    <AppContext.Provider
      value={{
        data,
        save,
        navigate,
        notify,
        artisan,
        show,
        close,
        act,
        modal,
        error,
      }}
    >
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => navigate("catalogue")}>
            <Flower strokeWidth={1.5} />
            Artisan Direct
          </button>
          <nav>
            {Object.entries(tabs).map(([key, text]) => (
              <button
                key={key}
                aria-current={page === key ? "page" : undefined}
                onClick={() => navigate(key)}
              >
                {text}
                {key === "quotes" && pending > 0 && (
                  <b className="badge">{pending}</b>
                )}
              </button>
            ))}
          </nav>
          <div className="controls">
            {!artisan && (
              <button
                className={"icon " + (page === "saved" ? "selected" : "")}
                onClick={() => navigate("saved")}
                aria-label="Saved designs"
              >
                <Heart fill={page === "saved" ? "currentColor" : "none"} />
              </button>
            )}
            <div className="switch" aria-label="Demo role">
              <button
                aria-pressed={!artisan}
                onClick={() => changeRole("buyer")}
              >
                <ShoppingBag />
                Buyer
              </button>
              <button
                aria-pressed={artisan}
                onClick={() => changeRole("artisan")}
              >
                <Store />
                Artisan
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="wrap">
        {job ? (
          <>
            <button className="back" onClick={() => navigate(page)}>
              <ChevronLeft size={18} />
              {tabs[page]}
            </button>
            <Job job={job} key={job.id + role + job.stage} />
          </>
        ) : page === "catalogue" || page === "saved" ? (
          <Catalogue
            saved={page === "saved"}
            key={page + role + data.designs.length}
          />
        ) : (
          <JobList orders={page === "orders"} />
        )}
      </main>
      <footer className="wrap">
        <span>Artisan Direct · Demo data on this browser</span>
        <button onClick={() => show("reset")}>
          <RotateCcw size={15} />
          Reset demo
        </button>
      </footer>
      {modal === "reset" && (
        <Dialog title="Reset demo">
          <div className="padding">
            <h2>Reset this demo?</h2>
            <p>
              This clears your designs, saved items, quotes and orders on this
              browser.
            </p>
            <button
              className="primary"
              onClick={() =>
                save(initialData, () => {
                  setRole("buyer");
                  navigate("catalogue");
                  notify("Demo reset");
                })
              }
            >
              Reset everything
            </button>
          </div>
        </Dialog>
      )}
      {modal === "guide" && (
        <Dialog title="How ordering works">
          <div className="padding">
            <h2>How ordering works</h2>
            <div className="guide">
              <ClipboardList />
              <div>
                <strong>Buyer · Request a quote</strong>
                <p>
                  Choose a design, size mix and quantity. Try 50 Noor Ivory
                  kurtis.
                </p>
              </div>
              <Mic />
              <div>
                <strong>Artisan · Prepare the quote</strong>
                <p>
                  Switch to Artisan at the top. Speak in Hindi or try the sample
                  sentence, review costs and send.
                </p>
              </div>
              <ShoppingBag />
              <div>
                <strong>Buyer · Confirm the order</strong>
                <p>
                  Switch back to Buyer to accept and simulate a direct payment.
                </p>
              </div>
              <Truck />
              <div>
                <strong>Artisan · Dispatch in batches</strong>
                <p>
                  Confirm payment, record shipments and switch to Buyer to
                  confirm receipt. All records and payments are for
                  demonstration.
                </p>
              </div>
            </div>
            <button className="primary" onClick={close}>
              Browse designs
            </button>
          </div>
        </Dialog>
      )}
      {(message || error) && (
        <div className="toast" role="status">
          {!error && <Check size={18} />}
          {error || message}
        </div>
      )}
    </AppContext.Provider>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
