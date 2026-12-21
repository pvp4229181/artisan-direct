import {
  useLanguage,
  SwitchLanguage,
  Listen,
  LanguageProvider,
} from "./Language";
import React, { useState, useEffect, useRef } from "react";
import { Account, api } from "./Account";
import { createRoot } from "react-dom/client";
import {
  Heart,
  Store,
  ShoppingBag,
  ChevronDown,
  Play,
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
import "./portals.css";
import { AppContext, Dialog } from "./ui";
import { initialData, transition } from "./model";
import { Catalogue } from "./Catalogue";
import { JobList, Job } from "./Jobs";
import { Brand, Home, GuidedDemo } from "./Portals";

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
function Workspace({ role, jobId, session, logout }) {
  const { t, hi, speak, auto } = useLanguage();
  const account = session?.user;
  const [data, setData] = useState(() => session?.data || read());
  const writing = useRef(false);
  const [busy, setBusy] = useState(false);
  const refreshId = useRef(0);
  const initialJob = data.jobs.find((j) => j.id === jobId);
  const [page, setPage] = useState(
    initialJob ? (initialJob.shipments ? "orders" : "quotes") : "catalogue",
  );
  const [active, setActive] = useState(jobId);
  const [modal, show] = useState(
    role === "artisan" && jobId === "new" ? "new" : null,
  );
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
  useEffect(() => {
    if (account) {
      window.addEventListener("focus", refresh);
      return () => window.removeEventListener("focus", refresh);
    }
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
      if (hi && auto) {
        const clip = error
          ? "error"
          : {
              "Design published to the buyer catalogue": "published",
              "Design deleted from the catalogue": "deleted",
              "Quote sent to the buyer": "waiting",
              "Reply sent in English": "messageSent",
              "Payment confirmed. Ready for production.": "ship",
              "Dispatch recorded": "sent",
              "Collection recorded": "sent",
              "Demo reset": "catalogue",
            }[message];
        if (
          clip ||
          window.speechSynthesis
            ?.getVoices()
            .some((v) => v.lang.startsWith("hi"))
        )
          speak(t(error || message), clip);
      }
      const timer = setTimeout(() => {
        notify("");
        fail("");
      }, 4800);
      return () => clearTimeout(timer);
    }
  }, [message, error]);
  async function refresh() {
    if (writing.current) return;
    const id = ++refreshId.current;
    try {
      const result = await api({ role, action: "load" });
      if (id !== refreshId.current) return;
      if (result.user.id !== account.id) return logout();
      setData(result.data);
    } catch (e) {
      if (e.status === 401) logout();
      else fail(e.message);
    }
  }
  async function save(update, after, command) {
    function commit() {
      const next = update(read());
      localStorage.setItem(storage, serialize(next));
      setData(next);
      fail("");
      after?.();
    }
    try {
      if (account) {
        if (writing.current) return;
        writing.current = true;
        setBusy(true);
        refreshId.current++;
        try {
          const result = await api({ ...command, role, userId: account.id });
          if (result.data) setData(result.data);
          after?.();
        } finally {
          writing.current = false;
          setBusy(false);
        }
        return;
      }
      if (navigator.locks) await navigator.locks.request(storage, commit);
      else commit();
    } catch (e) {
      if (e.status === 401) return logout();
      fail(
        e.name === "QuotaExceededError"
          ? "Browser storage full. Try a smaller image or reset the demo."
          : e.message,
      );
    }
  }
  function act(action, payload, notice, onSuccess) {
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
        if (action !== "message")
          navigate(action === "accept" ? "orders" : page, active);
        onSuccess?.();
        notify(notice);
      },
      { action, id: job.id, version: job.version, payload },
    );
  }
  useEffect(() => {
    if (!account || !active) return;
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 12000);
    return () => clearInterval(timer);
  }, [account, active]);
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
        account,
        busy,
      }}
    >
      <header>
        <div className="wrap top">
          <Brand />
          <nav>
            {Object.entries(tabs).map(([key, text]) => (
              <button
                key={key}
                aria-current={page === key ? "page" : undefined}
                onClick={() => {
                  navigate(key);
                  if (account) refresh();
                }}
              >
                {t(text)}
                {key === "quotes" && pending > 0 && (
                  <b className="badge">{pending}</b>
                )}
              </button>
            ))}
          </nav>
          <div className="controls">
            {artisan && <SwitchLanguage />}
            {!artisan && (
              <button
                className={"icon " + (page === "saved" ? "selected" : "")}
                onClick={() => navigate("saved")}
                aria-label="Saved designs"
              >
                <Heart fill={page === "saved" ? "currentColor" : "none"} />
              </button>
            )}
            <button className="identity" onClick={() => show("workspaces")}>
              {artisan ? <Store size={17} /> : <ShoppingBag size={17} />}
              {t(artisan ? "Artisan" : "Bulk buyer")}
              <ChevronDown size={15} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {!job && !modal && artisan && (
          <Listen
            clip={page}
            key={page}
            text={
              page === "catalogue"
                ? "अपने डिज़ाइन जोड़ने के लिए डिज़ाइन जोड़ें दबाएँ। खरीदार का संदेश देखने के लिए अनुरोध खोलें। भेजे गए माल की जानकारी ऑर्डर में मिलेगी।"
                : page === "quotes"
                  ? "भाव भेजने के लिए खरीदार का अनुरोध चुनें।"
                  : "भुगतान और डिलीवरी की जानकारी के लिए ऑर्डर चुनें।"
            }
          />
        )}
        {job ? (
          <>
            <button className="back" onClick={() => navigate(page)}>
              <ChevronLeft size={18} />
              {t(tabs[page])}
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
        {account ? (
          <>
            <span>
              {account.name} · {t(artisan ? "Artisan" : "Bulk buyer")}
            </span>
            <button onClick={() => save(null, logout, { action: "logout" })}>
              {t("Log out")}
            </button>
          </>
        ) : (
          <>
            <span>{t("Guest demo · Data on this browser")}</span>
            <button onClick={() => show("reset")}>
              <RotateCcw size={15} />
              {t("Reset data")}
            </button>
          </>
        )}
      </footer>
      {modal === "workspaces" && (
        <Dialog title={t("Workspaces")}>
          <div className="padding">
            <h2>
              {account?.name || t(artisan ? "Naaz Studio" : "Tara Boutique")}
            </h2>
            <p>{t(artisan ? "Artisan workspace" : "Bulk buyer workspace")}</p>
            <div className="workspaceLinks">
              {account && (
                <a
                  className="outline"
                  href={artisan ? "#buyer/login" : "#artisan/login"}
                >
                  {artisan ? <ShoppingBag size={18} /> : <Store size={18} />}
                  {artisan
                    ? t("Open bulk buyer workspace")
                    : "Open artisan workspace"}
                </a>
              )}
              {account ? (
                <button
                  className="outline"
                  onClick={() => save(null, logout, { action: "logout" })}
                >
                  {t("Log out")}
                </button>
              ) : (
                <a
                  className="outline"
                  href={
                    "#sandbox-" +
                    (artisan ? "buyer" : "artisan") +
                    (job ? "/" + job.id : "")
                  }
                >
                  {artisan ? <ShoppingBag size={18} /> : <Store size={18} />}
                  {artisan
                    ? t("Open bulk buyer workspace")
                    : "Open artisan workspace"}
                </a>
              )}
              <a className="primary" href="#demo">
                <Play size={16} />
                {t("Start guided demo")}
              </a>
              <a className="how" href="#home">
                {t("Back to home")}
              </a>
            </div>
          </div>
        </Dialog>
      )}
      {modal === "reset" && (
        <Dialog title={t("Reset demo")}>
          <div className="padding">
            <h2>{t("Reset this demo?")}</h2>
            <p>
              {t(
                "This clears your designs, saved items, quotes and orders on this browser.",
              )}
            </p>
            <button
              className="primary"
              onClick={() =>
                save(initialData, () => {
                  navigate("catalogue");
                  notify("Demo reset");
                })
              }
            >
              {t("Reset everything")}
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
                  Open the artisan workspace. Speak in Hindi or try the sample
                  sentence, review costs and send.
                </p>
              </div>
              <ShoppingBag />
              <div>
                <strong>Buyer · Confirm the order</strong>
                <p>
                  Return to the bulk buyer workspace to accept and simulate a
                  direct payment.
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
            <a className="how guideStart" href="#demo">
              {t("Start guided demo")}
            </a>
          </div>
        </Dialog>
      )}
      {(message || error) && (
        <div className="toast" role="status">
          {!error && <Check size={18} />}
          {t(error || message)}
        </div>
      )}
    </AppContext.Provider>
  );
}
function App() {
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    function routeChanged() {
      setRoute(location.hash);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", routeChanged);
    return () => window.removeEventListener("hashchange", routeChanged);
  }, []);
  const [role, jobId] = route.slice(1).split("/");
  if (role === "demo")
    return <GuidedDemo key={route} startAtQuote={jobId === "quote"} />;
  const enabled = !["buyer", "sandbox-buyer"].includes(role);
  return (
    <LanguageProvider enabled={enabled}>
      <Route role={role} jobId={jobId} route={route} />
    </LanguageProvider>
  );
}
function Route({ role, jobId, route }) {
  if (role === "artisan" || role === "buyer")
    return (
      <Account key={route} role={role} mode={jobId}>
        {(session, logout) => (
          <Workspace
            role={role}
            jobId={jobId === "new" ? "new" : null}
            session={session}
            logout={logout}
          />
        )}
      </Account>
    );
  if (role === "sandbox-artisan" || role === "sandbox-buyer")
    return <Workspace key={route} role={role.slice(8)} jobId={jobId} />;
  return <Home />;
}
createRoot(document.querySelector("#root")).render(<App />);
