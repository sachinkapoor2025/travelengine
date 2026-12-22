# TRAVLS travelengine

Serverless travel search MVP for TRAVLS. A traveller or compatible agent can describe a trip, receive sandbox inventory, see disclosed sponsored offers, and initiate a booking only after explicit approval.

This first slice runs without an always-on server. Next.js route handlers deploy as serverless functions. Quotes and bookings are signed tokens, and preference memory lives in a consent cookie until a hosted database is connected.

## What works now

- Natural-language trip search
- Sandbox flights, hotels, experiences and packages
- Budget, origin, destination and traveller parsing
- Consent-based preference memory
- Disclosed sponsored placements
- Quote + traveller approval + sandbox booking initiation
- Agent attribution
- MCP-compatible Agent Gateway at `/api/mcp`
- Sandbox reward concepts

Live supplier booking, payments, custody and RWA issuance are not connected.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy

This app is meant for a serverless host such as Vercel:

```bash
npx vercel
```

Set `TRAVLS_SIGNING_SECRET` in the host environment.

## Agent Gateway

`GET /api/mcp` documents the tools. Compatible clients can `POST` JSON-RPC:

```json
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }
```

## Inventory

Until live APIs are provided, every result is labelled sandbox.
