# TRAVLS travelengine

Serverless travel search MVP for TRAVLS. A traveller or compatible agent can describe a trip, receive sandbox inventory, see disclosed sponsored offers, approve a booking, and settle through a sandbox crypto gateway.

This app runs without an always-on server. Next.js route handlers deploy as serverless functions. Quotes, bookings and crypto invoices are signed tokens. Preference memory lives in a consent cookie until Postgres is switched on.

## What works now

- Natural-language trip search
- Sandbox flights, hotels, experiences and packages together
- Budget, origin, destination and traveller parsing
- Optional OpenAI intent parsing when `OPENAI_API_KEY` is set
- Consent-based preference memory
- Disclosed sponsored placements
- Quote + traveller approval
- Sandbox crypto checkout in USDT on BNB Smart Chain
- Agent attribution
- MCP-compatible Agent Gateway at `/api/mcp`
- Sandbox reward concepts
- Persistence adapter ready for a later Postgres URL

Live supplier booking, custody and RWA issuance are not connected.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Encrypted secrets

`OPENAI_API_KEY` is stored in `.env` as dotenvx ciphertext. The decryption key lives in `.env.keys` and is never committed.

```bash
# Put the plaintext key in .env.local, then encrypt it into .env
npm run env:encrypt-openai
```

GitHub Actions can still use the `OPENAI_API_KEY` repository secret. Vercel needs either `OPENAI_API_KEY` or `DOTENV_PRIVATE_KEY` so the encrypted `.env` can be unlocked.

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
