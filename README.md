# Stripe

Connect ADI agents and assistants to [Stripe](https://docs.stripe.com/mcp) through Stripe's official remote Model Context Protocol (MCP) server, and react automatically to incoming Stripe billing and payment webhooks.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `stripe` | Stripe's official Streamable HTTP MCP server (`https://mcp.stripe.com`) |
| trigger | `stripe-webhook` | Webhook trigger (`POST /api/hooks/stripe-webhook`) that verifies `Stripe-Signature`, emits `stripe.<event_type>` ADI events, and optionally launches an agent |

## What it does

- **Billing & customers** — Look up customers, subscriptions, invoices, products, and prices.
- **Payments & refunds** — Inspect payment intents, payment links, balances, and disputes.
- **Stripe docs** — Search up-to-date Stripe API and integration guides while coding.
- **Webhook automation** — Receive Stripe webhooks (`invoice.payment_failed`, `charge.dispute.created`, `checkout.session.completed`, etc.), verify `Stripe-Signature` (HMAC-SHA256 with timestamp tolerance), emit `stripe.<event_type>` events, and optionally launch an agent to investigate failed payments or disputes.

## Install it

```sh
adi-mono marketplace install adi/stripe
```

This registers:

1. The `stripe` MCP server definition (`https://mcp.stripe.com`, Streamable HTTP transport) in your ADI MCP store.
2. The `stripe-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp stripe
```

Verify both elements:

```sh
adi-mono mcp show stripe
adi-mono triggers show stripe-webhook
```

## Configure the webhook trigger

1. **Register on ADI Relay and enable the trigger**:

```sh
adi-mono triggers save stripe-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

2. **Add a webhook endpoint in Stripe** — In the Stripe Dashboard (**Developers → Webhooks → Add destination / endpoint**), paste your relay URL, select the events to listen to, and copy the **Signing secret** (`whsec_...`).

3. **Store the signing secret in ADI**:

```sh
adi-mono secrets set STRIPE_WEBHOOK_SECRET "whsec_..."
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `STRIPE_WEBHOOK_SECRET` | Name of the ADI secret holding your Stripe webhook signing secret (`whsec_...`). |
| `agent` | `""` | Optional ADI agent id to launch when a matching webhook arrives. |
| `events` | `invoice.payment_failed,charge.dispute.created` | Comma-separated Stripe event types that launch `agent` (`*` matches all). |
| `emit_events` | `true` | Emit `stripe.<event_type>` events onto the ADI event bus. |
| `tolerance_seconds` | `300` | Maximum allowed age (in seconds) of the `Stripe-Signature` timestamp (`0` disables replay window check). |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://mcp.stripe.com`)
- **Auth**: OAuth 2.1 — sign in with your Stripe account when prompted and select the account you want to authorize.

## Verify

Once connected and authenticated, try asking your agent:

> "List my recent Stripe customers and active products."

## Links

- Official MCP documentation: https://docs.stripe.com/mcp
- Stripe Webhooks documentation: https://docs.stripe.com/webhooks
