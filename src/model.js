export const money = (value) =>
  "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function day(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export const dateText = (date, hi = false) =>
  new Date(date + "T12:00:00").toLocaleDateString(hi ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const deliveryMethods = ["Courier", "Local delivery", "Buyer pickup"];
export const rates = {
  fabric: 220,
  basic: 180,
  heavy: 300,
  finishing: 50,
  packaging: 20,
  setup: 500,
  markup: 20,
};
export const example = "पचास कुर्तियाँ, भारी कढ़ाई, डिलीवरी सात सौ रुपये";
export function calculate({ qty, embroidery, fee, costs, unitPrice }) {
  if (unitPrice !== undefined) {
    const subtotal = qty * Number(unitPrice);
    return { subtotal, total: subtotal + fee };
  }
  const labour = costs[embroidery.toLowerCase()];
  const production =
    (costs.fabric + labour + costs.finishing + costs.packaging) * qty +
    costs.setup;
  const markup = Math.round(production * costs.markup) / 100;
  const subtotal = Math.round((production + markup) * 100) / 100;
  return {
    production,
    markup,
    subtotal,
    total: Math.round((subtotal + fee) * 100) / 100,
  };
}
export function initialData() {
  const designs = [
    ["Noor Ivory Kurti", "Ivory", "Cotton", "Floral jaal", 10, 220],
    ["Meher Sage Kurti", "Sage", "Mulmul", "Vine embroidery", 15, 260],
    ["Gul Blush Kurti", "Blush", "Chanderi", "Floral jaal", 10, 340],
    ["Zoya Indigo Kurti", "Indigo", "Cotton", "Paisley", 20, 235],
    ["Sahar Sky Kurti", "Sky blue", "Mulmul", "Vine embroidery", 10, 255],
    ["Rooh Marigold Kurti", "Marigold", "Chanderi", "Paisley", 15, 300],
  ].map(([name, color, fabric, motif, min, cost], i) => ({
    id: String(i),
    name,
    color,
    fabric,
    motif,
    min,
    img: "kurti-" + i + ".webp",
    costs: { ...rates, fabric: cost },
  }));
  return { designs, saved: [], jobs: [] };
}
export function deleteDesign(data, id) {
  const design = data.designs.find((item) => item.id === id);
  if (!design) return data;
  const next = {
    ...data,
    designs: data.designs.filter((item) => item.id !== id),
    saved: data.saved.filter((savedId) => savedId !== id),
  };
  // Historical requests share a single photo, even for large uploads.
  if (data.jobs.some((job) => job.design.id === id)) {
    next.orderPhotos = { ...data.orderPhotos, [id]: design.img };
  }
  return next;
}
export const shipped = (job) =>
  job.shipments.reduce((sum, s) => sum + s.qty, 0);
export const received = (job) =>
  shipped({ shipments: job.shipments.filter((s) => s.delivered) });
export function status(job) {
  if (job.stage !== "Production") return job.stage;
  if (received(job) === job.quote.qty)
    return job.quote.method === "Buyer pickup" ? "Collected" : "Delivered";
  if (shipped(job) === job.quote.qty) return "Dispatched";
  if (shipped(job) > 0) return "Partly dispatched";
  return "In production";
}
export function transition(job, role, action, payload) {
  const check = (who, stage) => {
    if (role !== who || job.stage !== stage)
      throw Error(
        "This request has changed. Reopen it to see the latest details.",
      );
  };
  switch (action) {
    case "message": {
      if (
        !["buyer", "artisan"].includes(role) ||
        !payload.en?.trim() ||
        !payload.hi?.trim() ||
        payload.en.length > 1200 ||
        payload.hi.length > 1200
      )
        throw Error("Check the message and try again.");
      if ((job.messages?.length || 0) >= 50)
        throw Error("This conversation has reached its 50-message demo limit.");
      return {
        ...job,
        messages: [
          ...(job.messages || []),
          { role, en: payload.en, hi: payload.hi },
        ],
      };
    }
    case "quote": {
      check("artisan", "Requested");
      const {
        qty,
        embroidery,
        fee,
        method,
        dispatch,
        arrival,
        costs,
        unitPrice,
      } = payload;
      if (
        !Number.isInteger(qty) ||
        qty < job.design.min ||
        qty > 10000 ||
        !["Basic", "Heavy"].includes(embroidery) ||
        !deliveryMethods.includes(method) ||
        fee < 0 ||
        !Number.isFinite(fee) ||
        (job.design.price !== undefined
          ? !Number.isInteger(unitPrice) || unitPrice < 1
          : !costs ||
            Object.values(costs).some((x) => !Number.isFinite(x) || x < 0)) ||
        dispatch < day() ||
        arrival < dispatch
      )
        throw Error("Check the quantity, rates and delivery dates.");
      const { subtotal, total } = calculate(payload);
      return {
        ...job,
        stage: "Quoted",
        previousTerms: payload,
        quote: {
          qty,
          embroidery,
          fee,
          method,
          dispatch,
          arrival,
          subtotal,
          total,
          unitPrice,
        },
      };
    }
    case "revise":
      check("buyer", "Quoted");
      return { ...job, stage: "Requested", note: payload };
    case "accept":
      check("buyer", "Quoted");
      return { ...job, stage: "Payment due", address: payload, shipments: [] };
    case "pay":
      check("buyer", "Payment due");
      return { ...job, stage: "Payment sent" };
    case "confirm":
      check("artisan", "Payment sent");
      return { ...job, stage: "Production" };
    case "ship": {
      check("artisan", "Production");
      if (
        !Number.isInteger(payload.qty) ||
        payload.qty <= 0 ||
        payload.qty + shipped(job) > job.quote.qty
      )
        throw Error("Check how many pieces are left.");
      if (job.shipments.some((s) => s.ref === payload.ref))
        throw Error("Enter a unique tracking reference.");
      const pickup = job.quote.method === "Buyer pickup";
      return {
        ...job,
        shipments: [
          ...job.shipments,
          { ...payload, delivered: pickup, date: day() },
        ],
      };
    }
    case "receive": {
      check("buyer", "Production");
      return {
        ...job,
        shipments: job.shipments.map((s) =>
          s.ref === payload ? { ...s, delivered: true } : s,
        ),
      };
    }
    default:
      throw Error("Unknown action");
  }
}
