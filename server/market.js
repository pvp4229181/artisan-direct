import { z } from "zod";
import { day, transition } from "../src/model.js";

const label = (n) => z.string().trim().min(1).max(n);
const quantity = z.int().min(1).max(10000);
const amount = z.int().min(0).max(1000000);
const date = z.iso.date();
const specifications = {
  qty: quantity,
  embroidery: z.enum(["Basic", "Heavy"]),
};
const requestSchema = z.object({
  ...specifications,
  color: label(60),
  sizes: label(90),
  pin: z.string().regex(/^[1-9]\d{5}$/),
  due: date,
  notes: z.string().max(200),
  notesHi: label(1200).optional(),
});
export const listingSchema = z.object({
  name: label(65),
  description: label(600),
  nameEn: label(160).optional(),
  descriptionEn: label(1200).optional(),
  price: amount.min(1),
  color: label(40),
  fabric: label(40),
  motif: label(60),
  min: quantity,
  img: z
    .string()
    .max(680000)
    .regex(/^(kurti-[0-5]\.webp|data:image\/webp;base64,[A-Za-z0-9+/]+=*)$/),
});
const quote = z.object({
  ...specifications,
  unitPrice: amount.min(1),
  method: z.enum(["Courier", "Local delivery", "Buyer pickup"]),
  fee: amount,
  dispatch: date,
  arrival: date,
});
const actions = {
  message: z.object({ en: label(1200), hi: label(1200) }),
  quote,
  revise: label(240),
  accept: label(200),
  pay: z.null(),
  confirm: z.null(),
  ship: z.object({
    qty: quantity,
    ref: label(60),
    carrier: label(60),
    eta: date.optional(),
  }),
  receive: label(60),
};
export class InputError extends Error {}
function requireValue(ok, message) {
  if (!ok) throw new InputError(message);
}
export function view(market, user) {
  const designs = market.designs.filter(
    (d) => user.role === "buyer" || d.owner === user.id,
  );
  const jobs = market.jobs.filter((job) =>
    user.role === "artisan"
      ? job.design.owner === user.id
      : job.buyerId === user.id,
  );
  return {
    designs,
    saved: market.saved[user.id] || [],
    jobs: jobs.map((job) => {
      if (user.role === "artisan") return job;
      const { previousTerms, ...visible } = job;
      return visible;
    }),
  };
}
export function change(market, user, command) {
  const { action, id, payload } = command;
  const design = market.designs.find((d) => d.id === id);
  if (action === "list") {
    requireValue(
      user.role === "artisan",
      "Choose an artisan account to list designs.",
    );
    requireValue(!design, "This design was already published.");
    const item = listingSchema.safeParse(payload);
    requireValue(
      item.success,
      "Check the image, description, price and order minimum.",
    );
    market.designs.unshift({
      ...item.data,
      id,
      owner: user.id,
      studio: user.name,
    });
  } else if (action === "delete") {
    requireValue(
      user.role === "artisan" && design?.owner === user.id,
      "This listing is unavailable.",
    );
    market.designs = market.designs.filter((d) => d.id !== id);
    for (const key in market.saved)
      market.saved[key] = market.saved[key].filter((x) => x !== id);
  } else if (action === "save") {
    requireValue(
      design && user.role === "buyer",
      "This listing is unavailable.",
    );
    const saved = new Set(market.saved[user.id]);
    if (payload === true) saved.add(id);
    else saved.delete(id);
    market.saved[user.id] = [...saved];
  } else if (action === "request") {
    requireValue(
      user.role === "buyer" && design,
      "This listing is unavailable.",
    );
    const request = requestSchema.parse(payload);
    requireValue(
      request.qty >= design.min && request.due >= day(),
      "Check the minimum quantity and delivery date.",
    );
    const jobId = z.uuid().parse(command.jobId);
    requireValue(
      !market.jobs.some((j) => j.id === jobId),
      "This request was already submitted.",
    );
    market.jobs.unshift({
      id: jobId,
      version: 1,
      design,
      request,
      buyer: user.name,
      buyerId: user.id,
      stage: "Requested",
      created: day(),
    });
  } else {
    const index = market.jobs.findIndex((j) => j.id === id);
    const job = market.jobs[index];
    requireValue(
      job &&
        (user.role === "artisan" ? job.design.owner : job.buyerId) === user.id,
      "Order unavailable.",
    );
    requireValue(
      job.version === command.version,
      "This order changed. Refresh the workspace to see the latest version.",
    );
    requireValue(Object.hasOwn(actions, action), "Unknown action.");
    const value = actions[action].parse(payload);
    if (action === "quote" && value.method === "Buyer pickup")
      requireValue(
        value.fee === 0 && value.dispatch === value.arrival,
        "Check pickup details.",
      );
    if (action === "ship" && job.quote?.method !== "Buyer pickup")
      requireValue(value.eta >= day(), "Check the arrival date.");
    try {
      market.jobs[index] = {
        ...transition(job, user.role, action, value),
        version: job.version + 1,
      };
    } catch (e) {
      throw new InputError(e.message);
    }
  }
  return market;
}
