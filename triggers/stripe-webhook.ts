import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[stripe-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawText = await trigger.text();
const headers = await trigger.headers();

const secretVar = trigger.extra("webhook_secret_env", "STRIPE_WEBHOOK_SECRET")!;
const webhookSecret = await secrets.get(secretVar);
const sigHeader = headers["stripe-signature"];

if (webhookSecret) {
  if (!sigHeader?.trim()) {
    console.error("[stripe-webhook] missing Stripe-Signature header");
    process.exit(1);
  }

  let timestamp = "";
  const v1Signatures: string[] = [];
  for (const part of sigHeader.split(",")) {
    const [k, ...rest] = part.trim().split("=");
    const v = rest.join("=");
    if (k === "t" && v) timestamp = v;
    else if (k === "v1" && v) v1Signatures.push(v);
  }

  if (!timestamp || v1Signatures.length === 0) {
    console.error("[stripe-webhook] malformed Stripe-Signature header");
    process.exit(1);
  }

  const tsNum = Number(timestamp);
  const toleranceSec = Number(trigger.extra("tolerance_seconds", "300"));
  if (
    Number.isFinite(tsNum) &&
    Number.isFinite(toleranceSec) &&
    toleranceSec > 0 &&
    Math.abs(Math.floor(Date.now() / 1000) - tsNum) > toleranceSec
  ) {
    console.error("[stripe-webhook] Stripe-Signature timestamp outside tolerance");
    process.exit(1);
  }

  const signedPayload = `${timestamp}.${rawText}`;
  const valid = v1Signatures.some((sig) =>
    trigger.verifyHmac({ secret: webhookSecret, signature: sig, payload: signedPayload }),
  );
  if (!valid) {
    console.error("[stripe-webhook] invalid Stripe-Signature");
    process.exit(1);
  }
} else {
  console.warn(
    `[stripe-webhook] ${secretVar} is not set — skipping Stripe-Signature verification`,
  );
}

let payload: Record<string, any>;
try {
  payload = JSON.parse(rawText);
} catch (err) {
  console.error(`[stripe-webhook] payload is not valid JSON: ${err}`);
  process.exit(1);
}

const rawType = typeof payload.type === "string" ? payload.type.toLowerCase() : "event";
const eventType = rawType.replace(/[^a-z0-9._-]+/g, "_") || "event";
const obj = payload.data?.object ?? {};

const objectId: string = typeof obj.id === "string" ? obj.id : "";
const customer: string =
  typeof obj.customer === "string" ? obj.customer : (obj.customer?.id ?? "");
const customerEmail: string = obj.customer_email ?? obj.receipt_email ?? obj.billing_details?.email ?? "";
const amount = obj.amount_due ?? obj.amount_paid ?? obj.amount ?? obj.amount_total;
const currency: string = typeof obj.currency === "string" ? obj.currency.toUpperCase() : "";
const status: string = typeof obj.status === "string" ? obj.status : "";
const livemode = Boolean(payload.livemode);

console.log(
  `[stripe-webhook] ${eventType}${objectId ? ` ${objectId}` : ""}${amount !== undefined && currency ? ` (${amount} ${currency})` : ""}`,
);

const summary = {
  id: payload.id ?? "",
  type: eventType,
  livemode,
  ...(objectId ? { object_id: objectId } : {}),
  ...(customer ? { customer } : {}),
  ...(customerEmail ? { customer_email: customerEmail } : {}),
  ...(amount !== undefined ? { amount } : {}),
  ...(currency ? { currency } : {}),
  ...(status ? { status } : {}),
};

if (trigger.extraBool("emit_events", true)) {
  const eventName = `stripe.${eventType}`;
  try {
    await events.emit(eventName, summary);
  } catch (err) {
    console.error(`[stripe-webhook] failed to emit ${eventName}: ${err}`);
  }
}

const agent = trigger.extra("agent");
const eventsRaw = trigger.extra("events", "invoice.payment_failed,charge.dispute.created")!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      );

if (agent && (!allowedEvents || allowedEvents.has(eventType))) {
  const lines = [
    `Stripe event: ${eventType}${livemode ? "" : " (test mode)"}`,
    objectId ? `Object ID: ${objectId}` : "",
    customer ? `Customer: ${customer}` : "",
    customerEmail ? `Email: ${customerEmail}` : "",
    amount !== undefined && currency ? `Amount: ${amount} ${currency}` : "",
    status ? `Status: ${status}` : "",
    "",
    "Use the stripe MCP server to inspect the customer, invoice/charge history, and subscription state, then summarize what happened and recommend follow-up actions.",
  ].filter((line, idx, arr) => line !== "" || (idx > 0 && idx < arr.length - 1));

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[stripe-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}
