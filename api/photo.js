import { get } from "@vercel/blob";
import { z } from "zod";
export default async function photo(req, res) {
  const id = z.uuid().safeParse(req.query.id);
  if (!id.success || req.method !== "GET") return res.status(404).end();
  const file = await get("photos/" + id.data + ".webp", { access: "private" });
  if (!file) return res.status(404).end();
  res.setHeader("Content-Type", "image/webp");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "public, max-age=86400, immutable");
  res.end(Buffer.from(await new Response(file.stream).arrayBuffer()));
}
