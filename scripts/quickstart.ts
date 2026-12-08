import { readFile } from "fs/promises";
import {
  T3nClient,
  TenantClient,
  setEnvironment,
  loadWasmComponent,
  resolveTrustAnchor,
  eth_get_address,
  metamask_sign,
  createEthAuthInput,
  getNodeUrl,
  toBaseUnits,
  fanOutGrant,
  invoke,
} from "@terminal3/t3n-sdk";

// Terminal 3 ADK walkthrough: Steps 0-5 on testnet.
// This file intentionally logs DIDs and results only. The agent apiKey is kept
// in memory for the single invocation below and is never printed or written.

setEnvironment("testnet");

const T3N_API_KEY = process.env.T3N_API_KEY;
if (!T3N_API_KEY) {
  throw new Error("T3N_API_KEY environment variable is required");
}

const wasmComponent = await loadWasmComponent();
const address = eth_get_address(T3N_API_KEY);
const t3n = new T3nClient({
  trustAnchor: await resolveTrustAnchor("testnet"),
  wasmComponent,
  handlers: { EthSign: metamask_sign(address, undefined, T3N_API_KEY) },
});

await t3n.handshake();
const did = await t3n.authenticate(createEthAuthInput(address));
const tenantDid = did.value;
console.log("Connected as tenant:", tenantDid);

const tenant = new TenantClient({
  t3n,
  baseUrl: getNodeUrl(),
  tenantDid,
  environment: "testnet",
});

// Step 4 (org): reuse the developer's existing organisation. Creating an org is
// not idempotent, and a fresh org starts at zero balance, so Path B uses the
// org that already exists and funds the agent from the developer's balance.
const orgs = await t3n.myOrgs();
if (orgs.length === 0) {
  throw new Error("No existing organisation found; create one explicitly before running this script.");
}
const orgValue = orgs[0] as any;
const orgDid: string =
  typeof orgValue === "string" ? orgValue : orgValue.value ?? orgValue.did?.value ?? orgValue.did;
console.log("Using organisation:", orgDid);

// Step 5: register the private customer-vault contract from agent-vault-starter.
const VAULT_TAIL = "vault";
const VAULT_WASM_PATH = "../agent-vault-starter/target/wasm32-wasip2/release/agent_vault_starter.wasm";
const VAULT_VERSIONS = Array.from({ length: 25 }, (_, i) => `0.1.${i}`);
const contractName = `z:${tenantDid.slice("did:t3n:".length)}:${VAULT_TAIL}`;

let contractId: number | undefined;
let vaultVersion = "";
for (const version of VAULT_VERSIONS) {
  try {
    const result = await tenant.contracts.register({
      tail: VAULT_TAIL,
      version,
      wasm: await readFile(VAULT_WASM_PATH),
    });
    contractId = result.contract_id;
    vaultVersion = version;
    console.log(`Registered ${result.name}@${version} as contract id ${contractId}`);
    break;
  } catch (err: any) {
    if (/not higher than current version/i.test(err.message) || /already exists/i.test(err.message)) {
      console.log(`${contractName}@${version} already registered; trying next version.`);
      continue;
    }
    throw err;
  }
}
if (contractId === undefined) {
  throw new Error(`Could not register ${contractName} with versions ${VAULT_VERSIONS.join(", ")}`);
}

// Explicit ACLs; omitting readers would silently deny all reads.
try {
  await tenant.maps.create({
    tail: VAULT_TAIL,
    visibility: "private",
    writers: { only: [contractId] },
    readers: { only: [contractId] },
  });
  console.log("Created private map:", VAULT_TAIL);
} catch (err: any) {
  if (/already exists/i.test(err.message)) {
    console.log("Private map already exists; updating ACLs for contract", contractId);
    await tenant.maps.update(VAULT_TAIL, {
      writers: { only: [contractId] },
      readers: { only: [contractId] },
    });
    console.log("Updated map ACLs for:", VAULT_TAIL);
  } else {
    throw err;
  }
}

// Store a fictional customer record (examples/customer.json from the starter).
const customer = JSON.parse(
  await readFile("../agent-vault-starter/examples/customer.json", "utf8"),
);
const stored = await t3n.executeAndDecode({
  contract_id: contractName,
  contract_version: vaultVersion,
  function_name: "store",
  input: customer,
});
console.log("Customer record stored in enclave:", JSON.stringify(stored));

// Step 4 (agent): create a fresh org-owned agent, fund it from the developer's
// own balance, and keep its one-time apiKey only in this process.
const agentName = `VaultQaAgent-${Date.now().toString().slice(-5)}`;
const agent = await t3n.createAgent(orgDid, agentName);
const agentDid = agent.agentDid.value;
const agentApiKey = agent.apiKey;
console.log("Created org agent:", agentDid, `(${agentName})`);

const funded = await t3n.fundAgent(agentDid, toBaseUnits(5), {
  note: "Initial agent funding for vault QA",
});
console.log("Funded agent with 5 credits; ledger seqNo:", funded.seqNo);

// Authorise the agent to ask yes/no questions about the customer's record.
const grants = fanOutGrant(
  {
    grantee: agentDid,
    contract_id: contractName,
    scopes: [],
    allowed_hosts: [],
  },
  ["check"],
);
await t3n.updateMemberDelegation(grants);
console.log("Granted check delegation to agent:", agentDid);

// The agent calls check for the data owner; it receives booleans, never values.
const rules = JSON.parse(await readFile("../agent-vault-starter/examples/rules.json", "utf8"));
const answer = await invoke({
  baseUrl: getNodeUrl(),
  apiKey: agentApiKey,
  request: {
    contract_id: contractName,
    contract_version: vaultVersion,
    function_name: "check",
    pii_did: tenantDid,
    input: rules,
  },
});
console.log("Agent check result (booleans only):", JSON.stringify(answer));
console.log("T3N Steps 0-5 complete. Contract id:", contractId);
