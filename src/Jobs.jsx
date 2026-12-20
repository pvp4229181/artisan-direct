import React, { useState } from "react";
import {
  ArrowRight,
  Package,
  Truck,
  CheckCircle2,
  Copy,
  Check,
} from "lucide-react";
import { useApp, Summary, Field, Submit, Empty } from "./ui";
import { money, dateText, day, shipped, received, status } from "./model";
import { Quote } from "./Quote";

export function JobList({ orders }) {
  const { data, artisan, navigate, account } = useApp();
  const list = data.jobs.filter((j) => Boolean(j.shipments) === orders);
  const title = orders ? "Orders" : artisan ? "Quote requests" : "My quotes";
  return (
    <>
      <h1 className="pageTitle">{title}</h1>
      {list.length === 0 && (
        <Empty
          title={orders ? "No orders yet" : "No requests yet"}
          text={
            orders
              ? "Accepted quotes will appear here."
              : artisan && account
                ? "Buyer requests for your designs will appear here."
                : artisan
                  ? "Open the bulk buyer workspace to send a request."
                  : "Choose a design to send your first bulk request."
          }
          button={
            orders
              ? "View quotes"
              : artisan && !account
                ? "Open bulk buyer workspace"
                : "View designs"
          }
          action={() => {
            if (!orders && artisan && !account) location.hash = "sandbox-buyer";
            else navigate(orders ? "quotes" : "catalogue");
          }}
        />
      )}
      {list.map((j) => (
        <button
          className="row"
          key={j.id}
          onClick={() => navigate(orders ? "orders" : "quotes", j.id)}
        >
          <img className="thumbnail" alt="" src={j.design.img} />
          <div>
            <h3>{j.design.name}</h3>
            <small>
              {dateText(j.created)} · {j.quote?.qty || j.request.qty} pieces
            </small>
          </div>
          <b>{j.stage === "Requested" ? "" : money(j.quote.total)}</b>
          <span className="status">{status(j)}</span>
          <ArrowRight size={19} />
        </button>
      ))}
    </>
  );
}
function QuoteSummary({ job }) {
  const q = job.quote;
  const { request } = job;
  const { notify } = useApp();
  async function copy() {
    const message = [
      (job.design.studio || "Naaz Studio · Lucknow") +
        " | Quote #" +
        job.id.slice(0, 6).toUpperCase(),
      job.design.name +
        " · " +
        q.qty +
        " pieces · " +
        q.embroidery +
        " embroidery",
      request.color + " · " + request.sizes,
      request.notes,
      "Products " +
        money(q.subtotal) +
        " + delivery " +
        money(q.fee) +
        " = " +
        money(q.total),
      q.method === "Buyer pickup"
        ? "Pickup on " + dateText(q.dispatch)
        : q.method +
          " dispatch " +
          dateText(q.dispatch) +
          " · Expected " +
          dateText(q.arrival),
      "Artisan Direct · Demo quotation",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(message);
      notify("Buyer quote copied");
    } catch {
      notify(
        "Clipboard unavailable. Select the quote text to copy it manually.",
      );
    }
  }
  return (
    <>
      <div className="titleRow">
        <h3>{job.shipments ? "Order terms" : "Workshop quote"}</h3>
        <button className="link" onClick={copy}>
          <Copy size={15} />
          Copy quote
        </button>
      </div>
      {(q.qty !== request.qty ||
        q.embroidery !== request.embroidery ||
        q.arrival > request.due) && (
        <p className="warning">
          The workshop proposed changes. Check the original request before
          accepting.
        </p>
      )}
      <Summary
        items={[
          [q.embroidery + " embroidery", q.qty + " pieces"],
          [
            q.method === "Buyer pickup" ? q.method : q.method + " dispatch",
            dateText(q.dispatch),
          ],
          ...(q.method === "Buyer pickup"
            ? []
            : [["Estimated arrival", dateText(q.arrival)]]),
          ["Products", money(q.subtotal)],
          ["Delivery", money(q.fee)],
          ["Total", money(q.total)],
        ]}
      />
    </>
  );
}
function Handoff({ job, role }) {
  if (useApp().account) return <p>Waiting for the {role} to respond.</p>;
  return (
    <a className="how" href={"#sandbox-" + role + "/" + job.id}>
      Continue as {role === "artisan" ? "artisan" : "bulk buyer"}{" "}
      <ArrowRight size={17} />
    </a>
  );
}
function Acceptance({ job }) {
  const { act, artisan } = useApp();
  const [edit, revise] = useState(false);
  if (artisan) return <Handoff role="buyer" job={job} />;
  if (edit)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          act("revise", e.target.elements.note.value, "Revision requested");
        }}
      >
        <Field
          name="note"
          label="What should the workshop change?"
          maxLength="240"
        />
        <Submit>Request revision</Submit>
        <button type="button" onClick={() => revise(false)}>
          Cancel
        </button>
      </form>
    );
  const pickup = job.quote.method === "Buyer pickup";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        act("accept", e.target.elements.address.value, "Order confirmed");
      }}
    >
      <Field
        label={pickup ? "Pickup point" : "Demo delivery address"}
        name="address"
        maxLength="200"
        defaultValue={
          pickup
            ? job.design.studio || "Naaz Studio, Lucknow"
            : "12 Sample Lane, " + job.request.pin
        }
      />
      <Submit>Accept quote & place order</Submit>
      <button type="button" className="link" onClick={() => revise(true)}>
        Ask for a revision
      </button>
    </form>
  );
}

function Fulfilment({ job }) {
  const { artisan, act } = useApp();
  const q = job.quote;
  const pickup = q.method === "Buyer pickup";
  const local = q.method === "Local delivery";
  const remaining = q.qty - shipped(job);
  const complete = received(job) === q.qty;
  const [error, fail] = useState("");
  function dispatch(e) {
    e.preventDefault();
    const shipment = Object.fromEntries(new FormData(e.target));
    shipment.qty = Number(shipment.qty);
    if (pickup || local) {
      shipment.ref = "Batch " + (job.shipments.length + 1);
      shipment.carrier = q.method;
    }
    shipment.ref = shipment.ref.trim();
    if (!shipment.ref || job.shipments.some((s) => s.ref === shipment.ref)) {
      fail("Use a unique tracking number.");
      return;
    }
    fail("");
    act("ship", shipment, pickup ? "Collection recorded" : "Dispatch recorded");
  }
  return (
    <>
      <div className="titleRow">
        <h3>{pickup ? "Pickup" : "Delivery"} tracking</h3>
        {complete ? <CheckCircle2 /> : <Truck />}
      </div>
      <p>{job.address}</p>
      <progress max={q.qty} value={shipped(job)} />
      <p>
        <strong>
          {shipped(job)} of {q.qty} pieces {pickup ? "collected" : "dispatched"}
        </strong>
        {!pickup && " · " + received(job) + " received"}
      </p>
      {job.shipments.map((s) => (
        <div className="shipment" key={s.ref}>
          <b>
            <Package size={18} />
            {s.qty} pieces ·{" "}
            {s.delivered ? (pickup ? "Collected" : "Delivered") : "In transit"}
          </b>
          <p>
            {s.carrier} · {s.ref} · {dateText(s.date)}
          </p>
          {s.eta && <p>Estimated delivery {dateText(s.eta)}</p>}
          {!artisan && !s.delivered && (
            <button
              className="outline"
              onClick={() => act("receive", s.ref, "Receipt confirmed")}
            >
              Confirm receipt of {s.qty} pieces
            </button>
          )}
        </div>
      ))}
      {artisan && remaining > 0 && (
        <form key={remaining} onSubmit={dispatch}>
          <h3>{pickup ? "Record pickup" : "Add shipment"}</h3>
          <Field
            name="qty"
            label={"Pieces (" + remaining + " remaining)"}
            type="number"
            min="1"
            max={remaining}
            defaultValue={Math.min(30, remaining)}
          />
          {!pickup && !local && (
            <div className="pair">
              <Field
                name="carrier"
                label="Courier"
                maxLength="60"
                defaultValue="Demo Express"
              />
              <Field
                name="ref"
                label="Tracking number"
                maxLength="60"
                defaultValue={
                  "AD-" + job.id.slice(0, 5) + "-" + (job.shipments.length + 1)
                }
              />
            </div>
          )}
          {!pickup && (
            <Field
              name="eta"
              label="Estimated delivery"
              type="date"
              min={day()}
              defaultValue={q.arrival < day() ? day(2) : q.arrival}
            />
          )}
          {error && <small role="alert">{error}</small>}
          <Submit>{pickup ? "Mark collected" : "Record dispatch"}</Submit>
        </form>
      )}
      {!artisan && remaining > 0 && (
        <p>
          The workshop has {remaining} pieces left to{" "}
          {pickup ? "hand over" : "dispatch"}.
        </p>
      )}
      {artisan && !remaining && !complete && <Handoff role="buyer" job={job} />}
    </>
  );
}
function Timeline({ job }) {
  const pickup = job.quote.method === "Buyer pickup";
  const labels = [
    "Confirmed",
    "Paid",
    ...(pickup ? [] : ["Dispatched"]),
    pickup ? "Collected" : "Delivered",
  ];
  let completed = 1;
  if (job.stage === "Production") {
    completed = 2;
    if (!pickup && shipped(job) === job.quote.qty) completed++;
    if (received(job) === job.quote.qty) completed++;
  }
  return (
    <ol className="timeline" aria-label="Order progress">
      {labels.map((label, i) => (
        <li className={i < completed ? "done" : ""} key={label}>
          <span>
            {i < completed ? <Check size={14} aria-label="Complete" /> : i + 1}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}
export function Job({ job }) {
  const { artisan, act } = useApp();
  const { design, request, stage } = job;
  const order = Boolean(job.shipments);
  const pending = stage === "Payment due";
  return (
    <>
      <div className="heading">
        <h1>
          {order ? "Order" : "Quote request"} #
          {job.id.slice(0, 6).toUpperCase()}
        </h1>
        <span className="status">{status(job)}</span>
      </div>
      {order && <Timeline job={job} />}
      <div className="columns">
        <aside>
          <div className="item">
            <img className="thumbnail" alt={design.color} src={design.img} />
            <div>
              <h3>{design.name}</h3>
              <p>
                {design.fabric} · {design.motif}
              </p>
            </div>
          </div>
          <h3>Original request</h3>
          <Summary
            items={[
              ["Buyer", job.buyer || "Tara Boutique"],
              ["Artisan", design.studio || "Naaz Studio"],
              ["Quantity", request.qty + " pieces"],
              ["Embroidery", request.embroidery],
              ["Colour", request.color],
              ["Sizes", request.sizes],
              ["Delivery PIN", request.pin],
              ["Wanted by", dateText(request.due)],
            ]}
          />
          {request.notes && <p>{request.notes}</p>}
          {job.note && (
            <p>
              <b>Revision request</b> · {job.note}
            </p>
          )}
          {order && <QuoteSummary job={job} />}
        </aside>
        <section className="panel">
          <div className="mobileItem">
            <img className="thumbnail" src={design.img} alt="" />
            <div>
              <h3>{design.name}</h3>
              <small>
                {request.color} · {request.sizes}
              </small>
            </div>
          </div>
          {stage === "Requested" &&
            (artisan ? (
              <Quote job={job} />
            ) : (
              <>
                <h2>Request sent</h2>
                <p>
                  {design.studio || "Naaz Studio"} can now prepare your
                  quotation in Hindi.
                </p>
                <Handoff role="artisan" job={job} />
              </>
            ))}
          {stage === "Quoted" && (
            <>
              <QuoteSummary job={job} />
              <Acceptance job={job} />
            </>
          )}
          {order && stage !== "Production" && (
            <>
              <h2>Direct payment</h2>
              <p>
                {money(job.quote.total)} payable to{" "}
                {design.studio || "Naaz Studio"}. This is a simulation. No money
                changes hands.
              </p>
              {pending && !artisan && (
                <button
                  className="primary"
                  onClick={() => act("pay", null, "Payment marked as sent")}
                >
                  Simulate payment sent
                </button>
              )}
              {pending && artisan && (
                <p>Waiting for the buyer to mark payment as sent.</p>
              )}
              {!pending && artisan && (
                <button
                  className="primary"
                  onClick={() =>
                    act(
                      "confirm",
                      null,
                      "Payment confirmed. Ready for production.",
                    )
                  }
                >
                  Confirm payment received
                </button>
              )}
              {!pending && !artisan && <Handoff role="artisan" job={job} />}
            </>
          )}
          {stage === "Production" && (
            <>
              <p className="paid">
                <CheckCircle2 size={17} /> Payment confirmed · Demo
              </p>
              <Fulfilment job={job} />
            </>
          )}
        </section>
      </div>
    </>
  );
}
