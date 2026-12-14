# Stripe MCP

Connect ADI agents and assistants to [Stripe](https://docs.stripe.com/mcp) through Stripe's official remote Model Context Protocol (MCP) server. Inspect customers, invoices, subscriptions, payment intents, and search Stripe documentation.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `stripe` | Stripe's official Streamable HTTP MCP server (`https://mcp.stripe.com`) |

## What it does

- **Billing & customers** — Look up customers, subscriptions, invoices, products, and prices.
- **Payments & refunds** — Inspect payment intents, payment links, balances, and disputes.
- **Stripe docs** — Search up-to-date Stripe API and integration guides while coding.

## Install it

```sh
adi-mono marketplace install adi/stripe
```

This registers the `stripe` MCP server definition (`https://mcp.stripe.com`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp stripe
```

Verify the server definition:

```sh
adi-mono mcp show stripe
```

## Authentication

- **Transport**: Streamable HTTP (`https://mcp.stripe.com`)
- **Auth**: OAuth 2.1 — sign in with your Stripe account when prompted and select the account you want to authorize.

## Verify

Once connected and authenticated, try asking your agent:

> "List my recent Stripe customers and active products."

## Links

- Official MCP documentation: https://docs.stripe.com/mcp
