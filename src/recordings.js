import numberTimings from "./numberAudio.json" with { type: "json" };

// Positions 0–99 are whole Hindi number words, followed by सौ, हज़ार, लाख.
export function amountClips(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 1000000) return [];
  const parts = ["price"];
  let rest = n;
  for (const [unit, index] of [
    [100000, 102],
    [1000, 101],
    [100, 100],
  ]) {
    if (rest >= unit) parts.push(Math.floor(rest / unit), index);
    rest %= unit;
  }
  if (rest) parts.push(rest);
  return [...parts, "rupees"];
}

let context;
const clips = new Map();
function load(name) {
  if (!clips.has(name)) {
    clips.set(
      name,
      fetch("/hi/" + name + ".mp3")
        .then((response) => {
          if (!response.ok) throw Error("Audio unavailable");
          return response.arrayBuffer();
        })
        .then((data) => context.decodeAudioData(data))
        .catch((error) => {
          clips.delete(name);
          throw error;
        }),
    );
  }
  return clips.get(name);
}
export function playHindi(parts, onFinish) {
  context ??= new AudioContext();
  const sources = [];
  let cancelled = false;
  async function start() {
    await context.resume();
    if (typeof parts === "object" && !Array.isArray(parts)) {
      const reply = await fetch("/api/hindi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Artisan-Direct": "1",
        },
        body: JSON.stringify({ text: parts.text }),
      });
      if (!reply.ok) throw Error("Audio unavailable");
      const buffer = await context.decodeAudioData(await reply.arrayBuffer());
      if (cancelled) return;
      const source = context.createBufferSource();
      sources.push(source);
      source.buffer = buffer;
      source.connect(context.destination);
      source.onended = () => {
        if (!cancelled) onFinish(false);
      };
      source.start();
      return;
    }
    const sequence = Array.isArray(parts) ? parts : [parts];
    const buffers = await Promise.all(
      sequence.map((part) => load(typeof part === "number" ? "numbers" : part)),
    );
    if (cancelled) return;
    let time = context.currentTime + 0.025;
    buffers.forEach((buffer, i) => {
      const source = context.createBufferSource();
      sources.push(source);
      source.buffer = buffer;
      source.connect(context.destination);
      const [offset, duration] =
        typeof sequence[i] === "number"
          ? numberTimings[sequence[i]]
          : [0, buffer.duration];
      if (i === buffers.length - 1)
        source.onended = () => {
          if (!cancelled) onFinish(false);
        };
      source.start(time, offset, duration);
      time += duration + 0.035;
    });
  }
  start().catch(() => {
    if (!cancelled) onFinish(true);
  });
  return () => {
    cancelled = true;
    sources.forEach((source) => source.stop());
  };
}
