import React, { createContext, useContext, useEffect, useRef } from "react";
import { X, ArrowRight } from "lucide-react";
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
export function Dialog({ title, children, wide = false }) {
  const ref = useRef(null);
  const { close, error } = useApp();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="dialogInner">
        <button aria-label="Close" className="round close" onClick={close}>
          <X />
        </button>
        {children}
        {error && (
          <div className="toast" role="alert">
            {error}
          </div>
        )}
      </section>
    </dialog>
  );
}
export function Field({ label, options, ...props }) {
  return (
    <label>
      {label}
      {options ? (
        <select required {...props}>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : (
        <input required {...props} />
      )}
    </label>
  );
}
export function Submit({ children, ...props }) {
  const { busy } = useApp() || {};
  return (
    <button
      className="primary"
      type="submit"
      {...props}
      disabled={busy || props.disabled}
    >
      {busy ? "Saving…" : children}
      <ArrowRight size={18} />
    </button>
  );
}
export function Summary({ items }) {
  return (
    <dl>
      {items.map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Empty({ title, text, action, button }) {
  return (
    <section className="empty">
      <h2>{title}</h2>
      <p>{text}</p>
      <button className="outline" onClick={action}>
        {button}
      </button>
    </section>
  );
}
