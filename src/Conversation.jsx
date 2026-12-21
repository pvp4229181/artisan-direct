import React, { useEffect, useRef, useState } from "react";
import {
  Languages,
  Mic,
  Square,
  Volume2,
  Send,
  Check,
  LoaderCircle,
  MessageCircle,
} from "lucide-react";
import { useLanguage } from "./Language";
import { useApp } from "./ui";
import { useDictation } from "./Quote";
import {
  demoAudio,
  localTranslation,
  requestHindi,
  sampleReply,
  sampleRequest,
  translateMessage,
} from "./messages";
import "./conversation.css";

export function HindiPlayback({ text, clip, label, disabled }) {
  const { playing, speak, stop, hi } = useLanguage();
  const active = playing === text;
  return (
    <>
      <button
        type="button"
        className="playMessage"
        disabled={disabled}
        onClick={() => {
          if (active) {
            stop();
            return;
          }
          speak(text, clip || { text }, true);
        }}
      >
        {active ? <Square size={15} /> : <Volume2 size={18} />}
        {active
          ? hi
            ? "रोकें"
            : "Stop audio"
          : label || (hi ? "हिन्दी में सुनें" : "Hear in Hindi")}
      </button>
    </>
  );
}

export function BuyerRequest({ job, demo = false, disabled = false }) {
  const { hi, speak, stop, playing, unavailable, auto } = useLanguage();
  const { request } = job;
  const note = job.note || request.notes || "";
  const [result, setResult] = useState(
    () => (!job.note && request.notesHi) || localTranslation(note, "en"),
  );
  const [pending, wait] = useState(false);
  const [failed, fail] = useState(false);
  const [speech, setSpeech] = useState("");
  const current = !!playing && playing === speech;
  const id = useRef(0);
  const isExample = demo && request.notes === sampleRequest;
  const phrase = isExample ? demoAudio : requestHindi(request, result);
  useEffect(() => {
    if (disabled) {
      id.current++;
      wait(false);
    }
  }, [disabled]);
  useEffect(
    () => () => {
      id.current++;
      stop();
    },
    [],
  );

  useEffect(() => {
    if (
      hi &&
      auto &&
      !demo &&
      job.stage === "Requested" &&
      navigator.userActivation?.hasBeenActive &&
      (!note || result)
    ) {
      setSpeech(phrase);
      speak(phrase, { text: phrase }, true);
    }
  }, [hi]);
  async function play() {
    if (playing && current) {
      stop();
      return;
    }
    const key = ++id.current;
    stop();
    let translated = result;
    if (note && !result) {
      wait(true);
      translated = await translateMessage(note, "en");
      if (id.current !== key) return;
      wait(false);
      setResult(translated);
      fail(!translated);
    }
    const message = isExample ? demoAudio : requestHindi(request, translated);
    const spoken =
      note && !translated
        ? message + "। खरीदार के अलग संदेश का अनुवाद नहीं हो पाया।"
        : message;
    setSpeech(spoken);
    speak(spoken, isExample ? "requestDemo" : { text: spoken }, true);
  }
  return (
    <div className="requestVoice">
      <div className="voiceCaption">
        {hi ? "खरीदार का अनुरोध" : "Buyer’s request"}
      </div>
      <p lang="hi">{phrase}</p>
      {note && !result && (
        <p className="original" lang="en">
          {note}
        </p>
      )}
      {failed && (
        <small role="alert">
          {hi
            ? "इस संदेश का अनुवाद नहीं हुआ। ऑर्डर की जानकारी सुन सकते हैं।"
            : "The custom note couldn’t be translated. Audio covers the order details. Retry to translate the note."}
        </small>
      )}
      <button
        type="button"
        className="playMessage"
        onClick={play}
        disabled={pending || disabled}
      >
        {pending ? (
          <LoaderCircle className="spin" size={16} />
        ) : current && playing ? (
          <Square size={15} />
        ) : (
          <Volume2 size={18} />
        )}
        {pending
          ? hi
            ? "अनुवाद हो रहा है…"
            : "Translating…"
          : current && playing
            ? hi
              ? "रोकें"
              : "Stop audio"
            : hi
              ? "अनुरोध सुनें"
              : "Hear request in Hindi"}
      </button>
      {unavailable && (
        <small role="alert">
          {hi
            ? "आवाज़ शुरू नहीं हुई। फिर कोशिश करें।"
            : "Audio unavailable. Please retry."}
        </small>
      )}
    </div>
  );
}

export function Composer({
  artisan,
  onSend,
  demo = false,
  saving = false,
  setRecording,
}) {
  const { hi, t, stop, speak, auto } = useLanguage();
  const [busy, setBusy] = useState("");
  const [text, setText] = useState("");
  const [feedback, help] = useState("");
  const [pending, wait] = useState(false);
  const [preview, previewText] = useState("");
  const attempt = useRef(0);
  useEffect(
    () => () => {
      attempt.current++;
      stop();
    },
    [],
  );
  function change(value) {
    attempt.current++;
    setText(value);
    previewText("");
    help("");
    wait(false);
  }
  function populate(value) {
    change(value);
    if (!hi) previewText(localTranslation(value, "hi") || "");
  }
  const { listen, Speech } = useDictation({
    busy,
    setBusy: (state) => {
      setBusy(state);
      setRecording?.(!!state);
    },
    setText: change,
    help,
    populate,
  });
  async function send(e) {
    e.preventDefault();
    if (!text.trim() || busy || pending || saving) return;
    stop();
    const key = ++attempt.current;
    wait(true);
    help("");
    const translated = await translateMessage(text, artisan ? "hi" : "en");
    if (key !== attempt.current) return;
    wait(false);
    if (!translated) {
      help(
        hi
          ? "अनुवाद पूरा नहीं हुआ। क्रोम में फिर कोशिश करें या उदाहरण चुनें। आपका जवाब अभी नहीं भेजा गया है।"
          : "Couldn’t translate this message. Retry in Chrome or use a sample. Your draft is still here.",
      );
      if (hi && auto)
        speak("अनुवाद पूरा नहीं हो पाया। कृपया फिर कोशिश करें।", "translateIssue");
      return;
    }
    onSend(
      artisan
        ? { hi: text.trim(), en: translated }
        : { en: text.trim(), hi: translated },
      () => change(""),
    );
  }
  const sample = demo
    ? sampleReply
    : artisan
      ? "हाँ हम समय पर डिलीवरी कर सकते हैं।"
      : "Can you deliver on time?";
  return (
    <form className="composer" onSubmit={send}>
      <div className="titleRow">
        <label htmlFor="messageDraft">
          {artisan
            ? hi
              ? "हिन्दी में जवाब दें"
              : "Reply in Hindi"
            : "Message the artisan"}
        </label>
        {artisan && Speech && (
          <button
            type="button"
            className="talk"
            disabled={pending || saving}
            onClick={listen}
          >
            {busy ? <Square size={14} /> : <Mic size={16} />}
            {busy ? (hi ? "रोकें" : "Stop") : hi ? "जवाब बोलें" : "Speak reply"}
          </button>
        )}
      </div>
      <textarea
        id="messageDraft"
        maxLength={400}
        rows={2}
        readOnly={!!busy || pending || saving}
        value={text}
        onChange={(e) => change(e.target.value)}
        lang={artisan ? "hi" : "en"}
        placeholder={
          artisan ? "जैसे, हाँ हम दस दिन में डिलीवरी कर सकते हैं।" : "Write in English…"
        }
      />
      {artisan && !Speech && (
        <small>
          {hi
            ? "आवाज़ के लिए क्रोम या कीबोर्ड का माइक इस्तेमाल करें।"
            : "Use Chrome or keyboard dictation for voice."}
        </small>
      )}
      {feedback && <small role="status">{t(feedback)}</small>}
      {preview && <small className="translationPreview">{preview}</small>}
      {artisan && text.trim() && !busy && text.length <= 400 && (
        <HindiPlayback
          text={text}
          label={hi ? "अपना जवाब सुनें" : "Play my reply"}
          clip={text === sampleReply ? "replyDemo" : null}
          disabled={pending || saving}
        />
      )}
      {text.length > 400 && (
        <small role="alert">
          {hi
            ? "जवाब को 400 अक्षरों तक छोटा करें।"
            : "Shorten your reply to 400 characters."}
        </small>
      )}
      <div className="composerTools">
        <button
          type="button"
          className="link"
          disabled={!!busy || pending || saving}
          onClick={() => {
            stop();
            populate(sample);
            if (demo && auto) speak(sample, "replyDemo", true);
          }}
        >
          {hi
            ? "उदाहरण आज़माएँ"
            : artisan
              ? "Use sample reply"
              : "Use sample question"}
        </button>
        <button
          type="submit"
          className="primary"
          disabled={
            !!busy || pending || saving || !text.trim() || text.length > 400
          }
        >
          {pending ? (
            <LoaderCircle className="spin" size={16} />
          ) : (
            <Send size={16} />
          )}
          {pending
            ? hi
              ? "अनुवाद हो रहा है…"
              : "Translating…"
            : demo
              ? hi
                ? "भाव और जवाब भेजें"
                : "Send reply & quote"
              : artisan
                ? hi
                  ? "जवाब भेजें"
                  : "Send reply"
                : "Send message"}
        </button>
      </div>
      <small className="translateHint">
        <Languages size={15} />
        {artisan
          ? hi
            ? "खरीदार को जवाब अंग्रेज़ी में मिलेगा।"
            : "The buyer receives your reply in English."
          : "The artisan can hear your message in Hindi."}
      </small>
    </form>
  );
}

export function Conversation({ job }) {
  const { hi } = useLanguage();
  const { act, artisan, busy, account } = useApp();
  const [recording, setRecording] = useState(false);
  const messages = job.messages || [];
  const active = job.stage === "Requested";
  const last = messages.at(-1);
  const [expanded, open] = useState(false);
  const log = useRef(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages.length, expanded]);
  return (
    <section className="conversation">
      <h3>
        <MessageCircle size={19} />
        {hi ? "बातचीत" : "Messages"}
        {messages.length > 0 && <small>{messages.length}</small>}
      </h3>
      {artisan && (
        <BuyerRequest
          key={job.note || "first"}
          job={job}
          disabled={recording}
        />
      )}
      {messages.length > 0 && (
        <div className="messages" role="log" ref={log}>
          {messages.map((m, i) => (
            <div
              key={i}
              className={
                m.role === (artisan ? "artisan" : "buyer") ? "mine" : "theirs"
              }
            >
              <b>
                {m.role === "artisan"
                  ? hi
                    ? "कारीगर"
                    : "Artisan"
                  : hi
                    ? "खरीदार"
                    : "Buyer"}
              </b>
              <p lang={artisan ? "hi" : "en"}>{artisan ? m.hi : m.en}</p>
              {artisan && m.role === "buyer" && (
                <HindiPlayback text={m.hi} disabled={recording} />
              )}
              {m.role !== (artisan ? "artisan" : "buyer") && (
                <details>
                  <summary>{hi ? "मूल संदेश" : "Show original"}</summary>
                  <p>{artisan ? m.en : m.hi}</p>
                </details>
              )}
            </div>
          ))}
        </div>
      )}
      {(artisan && active) || expanded ? (
        <Composer
          artisan={artisan}
          saving={busy}
          setRecording={setRecording}
          onSend={(payload, done) =>
            act(
              "message",
              payload,
              artisan ? "Reply sent in English" : "Message sent in Hindi",
              done,
            )
          }
        />
      ) : (
        <button className="link" onClick={() => open(true)}>
          {hi ? "संदेश लिखें" : last ? "Reply" : "Write a message"}
        </button>
      )}
      {last && last.role === (artisan ? "artisan" : "buyer") && (
        <small className="translateHint">
          <Check size={15} />
          {hi
            ? "अंग्रेज़ी में भेजा गया"
            : artisan
              ? "Sent in English"
              : "Sent in Hindi"}
        </small>
      )}
      {last && artisan && !account && active && (
        <a className="how" href={"#sandbox-buyer/" + job.id}>
          {hi ? "खरीदार का पेज देखें" : "See buyer view"}
        </a>
      )}
    </section>
  );
}
