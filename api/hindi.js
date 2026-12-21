import synthesize from "espeak-ng";
import { z } from "zod";

// Render only the Hindi text being played. Never store request or reply audio.
export default async function hindi(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (
    req.method !== "POST" ||
    req.headers["x-artisan-direct"] !== "1" ||
    (req.headers.origin &&
      new URL(req.headers.origin).host !== req.headers.host)
  )
    return res.status(403).end();
  const parsed = z
    .string()
    .trim()
    .min(1)
    .max(1200)
    .regex(/[\u0900-\u097f]/u)
    .safeParse(req.body?.text);
  if (!parsed.success) return res.status(400).end();
  const text = parsed.data.replace(/[<>\[\]\x00-\x1f]/g, " ");
  const voice = await synthesize({
    arguments: ["-v", "hi", "-s", "145", "-w", "message.wav", "--", text],
  });
  const data = voice.FS.readFile("message.wav");
  res.setHeader("Content-Type", "audio/wav");
  res.end(Buffer.from(data));
}
