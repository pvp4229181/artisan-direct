import { useLanguage, SwitchLanguage } from "./Language";
import React, { createContext, useContext, useEffect, useRef } from "react";
import { X, ArrowRight } from "lucide-react";
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
export function Dialog({ title, children, wide = false }) {
  const { t, hi } = useLanguage();
  const ref = useRef(null);
  const { close, error, artisan } = useApp();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      aria-label={t(title)}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="dialogInner">
        {artisan && (
          <div className="dialogLang">
            <SwitchLanguage />
          </div>
        )}
        <button aria-label={t("Close")} className="round close" onClick={close}>
          <X />
        </button>
        {children}
        {error && (
          <div className="toast" role="alert">
            {t(error)}
          </div>
        )}
      </section>
    </dialog>
  );
}
export function Field({ label, options, ...props }) {
  const { t, hi } = useLanguage();
  return (
    <label>
      {t(label)}
      {options ? (
        <select required {...props}>
          {options.map((option) => (
            <option key={option} value={option}>
              {t(option)}
            </option>
          ))}
        </select>
      ) : (
        <input required {...props} />
      )}
    </label>
  );
}
export function Submit({ children, ...props }) {
  const { t, hi } = useLanguage();
  const { busy } = useApp() || {};
  return (
    <button
      className="primary"
      type="submit"
      {...props}
      disabled={busy || props.disabled}
    >
      {busy ? t("Saving…") : t(children)}
      <ArrowRight size={18} />
    </button>
  );
}
export function Summary({ items }) {
  const { t, hi } = useLanguage();
  return (
    <dl>
      {items.map(([key, value]) => (
        <div key={key}>
          <dt>{t(key)}</dt>
          <dd>{t(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Empty({ title, text, action, button }) {
  const { t, hi } = useLanguage();
  return (
    <section className="empty">
      <h2>{t(title)}</h2>
      <p>{t(text)}</p>
      <button className="outline" onClick={action}>
        {t(button)}
      </button>
    </section>
  );
}
