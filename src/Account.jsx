import { useLanguage, SwitchLanguage, Listen } from "./Language";
import React, { useEffect, useState } from "react";
import { Brand } from "./Portals";
import { Field, Submit } from "./ui";
import { ChevronLeft, Play } from "lucide-react";
import "./account.css";

export async function api(command) {
  const response = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Artisan-Direct": "1" },
    body: JSON.stringify(command),
  });
  const result = await response.json().catch(() => ({
    error:
      "Account services are unavailable here. Open the hosted site or try the demo.",
  }));
  if (result.error || !response.ok)
    throw Object.assign(new Error(result.error || "Try again in a moment."), {
      status: response.status,
    });
  return result;
}

export function Account({ role, mode, children }) {
  const { t, hi, auto, speak } = useLanguage();
  const [session, login] = useState(null);
  const [pending, wait] = useState(true);
  const [error, fail] = useState("");
  useEffect(() => {
    if (auto && hi && error) speak(t(error));
  }, [error]);
  const signup = mode === "signup";
  const artisan = role === "artisan";
  useEffect(() => {
    let current = true;
    api({ action: "load", role })
      .then((result) => {
        if (current) login(result);
      })
      .catch((e) => {
        if (current && e.status !== 401) fail(e.message);
      })
      .finally(() => {
        if (current) wait(false);
      });
    return () => {
      current = false;
    };
  }, [role]);
  async function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    fail("");
    try {
      const result = await api({
        ...fields,
        role,
        action: signup ? "signup" : "login",
      });
      login(result);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  if (session)
    return children(session, () => {
      login(null);
      location.hash = role + "/login";
    });
  return (
    <>
      <header>
        <div className="wrap top portalTop">
          <Brand />
          {artisan && <SwitchLanguage />}
          <a href="#demo" className="how">
            <Play size={16} />
            {t("Guided demo")}
          </a>
        </div>
      </header>
      <main className="wrap">
        <a href="#home" className="back">
          <ChevronLeft size={18} />
          {t("Choose another role")}
        </a>
        <div className="authLayout">
          <img src={role + ".webp"} alt="" />
          <section>
            <Listen
              clip={signup ? "signup" : "login"}
              text={
                signup
                  ? "कार्यशाला का नाम, यूज़रनेम और पासवर्ड भरकर खाता बनाएँ। या बिना खाते के आज़माएँ।"
                  : "यूज़रनेम और पासवर्ड भरें और लॉग इन करें। पहली बार आए हैं तो खाता बनाएँ।"
              }
            />
            <h1>{t(artisan ? "Artisan" : "Bulk buyer")}</h1>
            <p>
              {artisan
                ? t("Publish your designs and respond to bulk requests.")
                : "Find designs and order directly from workshops."}
            </p>
            <div className="authTabs">
              {["login", "signup"].map((key) => (
                <a
                  key={key}
                  aria-current={
                    signup === (key === "signup") ? "page" : undefined
                  }
                  href={"#" + role + "/" + key}
                >
                  {t(key === "signup" ? "Sign up" : "Log in")}
                </a>
              ))}
            </div>
            <form onSubmit={submit}>
              {signup && (
                <Field
                  name="name"
                  label={artisan ? "Workshop name" : "Buyer or business name"}
                  autoComplete="organization"
                  minLength={2}
                  maxLength={60}
                />
              )}
              <Field
                name="username"
                label="Username"
                autoComplete="username"
                autoCapitalize="none"
                pattern={"[a-zA-Z0-9_.\u0900-\u0963\u0966-\u096f\\-]{3,32}"}
                title={t(
                  "Use 3–32 letters, numbers, dots, underscores or hyphens.",
                )}
              />
              <Field
                name="password"
                label="Password"
                type="password"
                minLength={8}
                maxLength={128}
                autoComplete={signup ? "new-password" : "current-password"}
              />
              {signup && (
                <small>
                  {t(
                    "Use at least 8 characters. Your business name appears on listings or quote requests.",
                  )}
                </small>
              )}
              {error && (
                <small className="warning" role="alert">
                  {t(error)}
                </small>
              )}
              <Submit disabled={pending}>
                {t(
                  pending
                    ? "Please wait…"
                    : signup
                      ? "Create account"
                      : "Log in",
                )}
              </Submit>
            </form>
            <a
              href={artisan ? "#sandbox-artisan" : "#sandbox-buyer"}
              className="how guest"
            >
              {t("Try as a guest")}
            </a>
          </section>
        </div>
      </main>
    </>
  );
}
