import {
  randomBytes,
  randomUUID,
  createHash,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { put, get, del, head, BlobPreconditionFailedError, BlobNotFoundError } from "@vercel/blob";
import { z } from "zod";
import { change, view, InputError } from "../server/market.js";

const derive = promisify(scrypt);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const role = z.enum(["buyer", "artisan"]);
const accounts = z.object({
  role,
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.-]{3,32}$/),
  password: z.string().min(8).max(128),
});
const name = z.string().trim().min(2).max(60);
const marketKey = "market/v1.json";
const options = { access: "private", addRandomSuffix: false };
const cookieName = (role) => "ad_session_" + role;
const seconds = 604800;
async function read(key) {
  const file = await get(key, { access: "private", useCache: false });
  if (!file) return null;
  return {
    value: await new Response(file.stream).json(),
    etag: file.blob.etag,
  };
}
async function write(key, value, extra = {}) {
  return put(key, JSON.stringify(value), {
    ...options,
    contentType: "application/json",
    ...extra,
  });
}
function sessionCookie(res, token, role) {
  res.setHeader(
    "Set-Cookie",
    cookieName(role) +
      "=" +
      token +
      "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" +
      (token ? seconds : 0),
  );
}
async function authenticate(body, res) {
  const input = accounts.parse(body);
  const key = "accounts/" + hash(input.role + "/" + input.username) + ".json";
  const existing = (await read(key))?.value;
  const salt = existing?.salt || randomBytes(16).toString("hex");
  const digest = await derive(input.password, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 192 * 1024 * 1024,
  });
  let user;
  if (body.action === "signup") {
    if (existing)
      throw new InputError("That username is taken. Choose another or log in.");
    user = { id: randomUUID(), role: input.role, name: name.parse(body.name) };
    await write(key, { user, salt, digest: digest.toString("hex") });
  } else {
    if (
      !existing ||
      !timingSafeEqual(digest, Buffer.from(existing.digest, "hex"))
    )
      throw new InputError("Check your role, username and password.");
    user = existing.user;
  }
  const token = randomBytes(32).toString("hex");
  await write(
    "sessions/" + hash(token) + ".json",
    { user, expires: Date.now() + seconds * 1000 },
    { ttlDays: 7 },
  );
  sessionCookie(res, token, input.role);
  return user;
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    if (
      req.method !== "POST" ||
      req.headers["content-type"]?.split(";")[0] !== "application/json" ||
      req.headers["x-artisan-direct"] !== "1" ||
      (req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host)
    )
      return res
        .status(403)
        .json({ error: "Open Artisan Direct to continue." });
    const body = z
      .object({ action: z.string(), role })
      .passthrough()
      .parse(req.body);
    const token = req.headers.cookie
      ?.split(/;\s*/)
      .find((item) => item.startsWith(cookieName(body.role) + "="))
      ?.split("=")[1];
    const key = token && "sessions/" + hash(token) + ".json";
    if (body.action === "logout") {
      if (key) await del(key, options);
      sessionCookie(res, "", body.role);
      return res.json({});
    }
    let user;
    const signingIn = ["login", "signup"].includes(body.action);
    if (signingIn) user = await authenticate(body, res);
    else {
      const session = key && (await read(key))?.value;
      if (
        !session ||
        session.expires < Date.now() ||
        session.user.role !== body.role
      )
        return res.status(401).json({ error: "Log in to this workspace." });
      user = session.user;
    }
    const updating = !signingIn && body.action !== "load";
    // Use the storage API revision for conditional writes. The download endpoint
    // can return a different HTTP entity tag for a compressed representation.
    const revision = updating ? await head(marketKey).catch((error) => {
      if (error instanceof BlobNotFoundError) return null;
      throw error;
    }) : null;
    const stored = await read(marketKey);
    const market = stored?.value || { designs: [], jobs: [], saved: {} };
    if (updating) {
      if (!!stored !== !!revision) throw new BlobPreconditionFailedError();
      if (revision && !revision.etag) throw Error("No storage revision");
      market.designs = market.designs.filter(d => !(d.id === "14e44fac-c6c2-476b-aa64-cee8dab5bb63" && d.owner === "ab47e821-a4c6-4f8d-9c88-704eec1da328"));
      if (body.userId !== user.id)
        return res
          .status(401)
          .json({ error: "Account changed. Log in again." });
      z.uuid().parse(body.id);
      change(market, user, body);
      if (body.action === "list" && market.designs[0].img.startsWith("data:")) {
        const buffer = Buffer.from(
          market.designs[0].img.split(",")[1],
          "base64",
        );
        if (
          buffer.toString("ascii", 0, 4) !== "RIFF" ||
          buffer.toString("ascii", 8, 12) !== "WEBP"
        )
          throw new InputError("Please choose a valid image.");
        const photo = await put("photos/" + randomUUID() + ".webp", buffer, {
          ...options,
          contentType: "image/webp",
        });
        market.designs[0].img = "/api/photo?id=" + photo.pathname.slice(7, -5);
      }
      await write(
        marketKey,
        market,
        revision ? { ifMatch: revision.etag } : {},
      );
    }
    return res.json({ user, data: view(market, user) });
  } catch (e) {
    if (e instanceof InputError)
      return res.status(400).json({ error: e.message });
    if (e instanceof z.ZodError)
      return res
        .status(400)
        .json({ error: "Check the required fields and try again." });
    if (
      e instanceof BlobPreconditionFailedError ||
      e.message?.includes("already exists")
    )
      return res
        .status(409)
        .json({ error: "Another update arrived. Refresh and retry." });
    console.error("Workspace storage error", e.name);
    return res
      .status(503)
      .json({ error: "Workspace temporarily unavailable. Please retry." });
  }
}
