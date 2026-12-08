# Agent Sentinel - TEE-enclave travel data agent

Built for the Terminal 3 **Build + Scale Agent Micro Grant**.

Agent Sentinel lets an autonomous agent answer yes/no questions about a traveller's
sensitive data without ever exposing the raw records. The customer data lives inside a
Terminal 3 confidential-computing enclave in scoped key-value maps; the agent receives only
verified answers and explicitly delegated outbound actions.

## What is actually built and verified

- Rust/WASM contract `z-tenant-flight` v0.7.0, compiled to `wasm32-wasip2`
  (sources in `src/`, interface in `wit/`).
- Registered on Terminal 3 **testnet** as contract id **1154**, map
  `z:578d95facf0bb4efdacd191de4cbde2d4661c89a:flight`.
- Tenant DID: `did:t3n:578d95facf0bb4efdacd191de4cbde2d4661c89a`
- Governing organisation DID: `did:t3n:de1c6ca6eef04fa1d87137ab9e9cf1ffc0c625b3`
- Agent DID: `did:t3n:b142a89ece06ce1a8a812889daaac42dc4279482`
- Agent funded with 10 testnet credits from the organisation (transaction seqNo `24921`).
- Member delegation granted for scoped egress to travel/airline APIs.
- End-to-end enclave invocation returned `{ has_passport: true, saved: true }`.

## Repository layout

- `src/` - Rust contract modules (booking, traveller, countries, search, lib).
- `wit/` - WIT world and pinned host interface dependencies.
- `examples/` - traveller and scanner records used in verification.
- `starter/flight.ts` - tenant-side SDK example for seeding records and creating an agent.
- `scripts/quickstart.ts` - connect, authenticate, register, fund and invoke the contract.

No API keys, agent keys or credentials are committed: all scripts read them from
environment variables. This is a testnet build; no production PII is used.

## Running it

```bash
cd starter && npm install
export T3N_API_KEY="..."       # your own key
npx tsx flight.ts
```

## Scope for the grant

The submitted scope is the existing working enclave workflow plus: (1) additional
masked travel-data providers, (2) a small dashboard showing delegations and credit burn,
and (3) a mainnet deployment after review. The requested award is the grant's top-builder
amount, not a separate multi-thousand-dollar request.

AI-assisted development was used; the contract, deployment, transaction and test results
above were executed and verified on Terminal 3 testnet.
