import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";
import { Languages, Volume2, Square } from "lucide-react";
import "@fontsource-variable/noto-sans-devanagari";
import { hindi } from "./hindi";
import "./language.css";

const Language = createContext(null);
export const useLanguage = () => useContext(Language);
const key = "artisan-direct-language";
const identity = (text) => text;
const translate = (text) =>
  typeof text === "string" && Object.hasOwn(hindi, text) ? hindi[text] : text;

export function LanguageProvider({ children, enabled = true }) {
  const [pref, setPref] = useState(() =>
    location.hash === "#sandbox-artisan/new/hi"
      ? "hi"
      : localStorage.getItem(key) ||
        (navigator.language.startsWith("hi") ? "hi" : "en"),
  );
  const hi = enabled && pref === "hi";
  const [auto, setAuto] = useState(
    () => localStorage.getItem("artisan-direct-audio") !== "off",
  );
  function toggleAudio() {
    stop();
    localStorage.setItem("artisan-direct-audio", auto ? "off" : "on");
    setAuto(!auto);
  }
  const [playing, play] = useState(false);
  const [unavailable, warn] = useState(false);
  const utterance = useRef(null);
  const t = hi ? translate : identity;
  function stop() {
    if (utterance.current) {
      utterance.current = null;
      window.speechSynthesis?.cancel();
      play(false);
    }
  }
  function speak(message) {
    stop();
    if (!message || !hi) return;
    const engine = window.speechSynthesis;
    if (!engine || !window.SpeechSynthesisUtterance) return warn(true);
    const voice = engine.getVoices().find((v) => /^hi([-_]|$)/i.test(v.lang));
    const line = new SpeechSynthesisUtterance(
      message.replace(/₹([\d,.]+)/g, (_, n) => n.replaceAll(",", "") + " रुपये"),
    );
    line.lang = "hi-IN";
    if (voice) line.voice = voice;
    line.rate = 0.94;
    utterance.current = line;
    line.onend = line.onerror = (e) => {
      if (utterance.current !== line) return;
      utterance.current = null;
      play(false);
      if (e.type === "error") warn(true);
    };
    warn(false);
    play(true);
    try {
      engine.speak(line);
    } catch {
      stop();
      warn(true);
    }
  }
  useEffect(() => {
    if (enabled && hi) localStorage.setItem(key, "hi");
    document.documentElement.lang = hi ? "hi" : "en";
    if (hi) window.speechSynthesis?.getVoices();

    return () => {
      stop();
    };
  }, [hi]);
  function toggle() {
    stop();
    const next = hi ? "en" : "hi";
    localStorage.setItem(key, next);
    setPref(next);
  }
  return (
    <Language.Provider
      value={{
        hi,
        t,
        toggle,
        speak,
        stop,
        playing,
        unavailable,
        auto,
        toggleAudio,
      }}
    >
      {children}
    </Language.Provider>
  );
}

export function SwitchLanguage() {
  const { hi, toggle } = useLanguage();
  return (
    <button
      type="button"
      className="language"
      onClick={toggle}
      lang={hi ? "en" : "hi"}
    >
      <Languages size={17} />
      {hi ? "English" : "हिन्दी"}
    </button>
  );
}

export function Listen({ text }) {
  const { hi, speak, stop, playing, unavailable, auto, toggleAudio } =
    useLanguage();
  useEffect(() => {
    if (hi && auto && navigator.userActivation?.hasBeenActive) speak(text);
    return stop;
  }, [hi, auto]);
  if (!hi || !text) return null;
  return (
    <span className="listenBox">
      <button
        type="button"
        className="listen"
        onClick={() => (playing ? stop() : speak(text))}
      >
        {playing ? <Square size={15} /> : <Volume2 size={18} />}
        {playing ? "रोकें" : "सुनें"}
      </button>
      <button
        type="button"
        className="autoRead"
        aria-pressed={auto}
        onClick={toggleAudio}
      >
        {auto ? "आवाज़ बंद करें" : "आवाज़ चालू करें"}
      </button>
      {unavailable && (
        <small role="alert">
          आवाज़ उपलब्ध नहीं है। फ़ोन में हिन्दी की आवाज़ चालू करें।
        </small>
      )}
    </span>
  );
}
