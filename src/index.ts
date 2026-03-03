import { program } from "commander";
import { fetchContract } from "./sourcify";
import { verify, waitForResult } from "./etherscan";
import { VerificationStatus } from "./types";

const CHAIN_ALIASES: Record<string, number> = {
  mainnet: 1,
  sepolia: 11155111,
  holesky: 17000,
  bsc: 56,
  polygon: 137,
  gnosis: 100,
  arbitrum: 42161,
  optimism: 10,
  base: 8453,
  avalanche: 43114,
  linea: 59144,
  scroll: 534352,
};

function resolveChainId(chain: string): number {
  const id = Number(chain);
  if (!isNaN(id) && id > 0) return id;

  const alias = CHAIN_ALIASES[chain.toLowerCase()];
  if (alias) return alias;

  const available = Object.keys(CHAIN_ALIASES).join(", ");
  throw new Error(
    `Unknown chain "${chain}". Use a numeric chain ID or one of: ${available}`
  );
}

async function main(contract: string, opts: {
  chain: string;
  apiKey: string;
  constructorArgs?: string;
  exactOnly?: boolean;
}) {
  const chainId = resolveChainId(opts.chain);

  console.log(`Fetching contract ${contract} from Sourcify (chain ${chainId})...`);
  const sourcifyData = await fetchContract(chainId, contract);

  const isExact = sourcifyData.match === "exact_match";

  if (opts.exactOnly && !isExact) {
    throw new Error(
      "Contract is only a partial match on Sourcify. Use without --exact-only to accept partial matches."
    );
  }

  console.log(`Found ${isExact ? "exact" : "partial"} match on Sourcify`);

  const target = sourcifyData.compilation.fullyQualifiedName;
  const version = `v${sourcifyData.compilation.compilerVersion}`;

  let constructorArgs =
    opts.constructorArgs ??
    sourcifyData.creationBytecode?.transformationValues?.constructorArguments ??
    "";

  // Etherscan expects constructor args without 0x prefix
  if (constructorArgs.startsWith("0x")) {
    constructorArgs = constructorArgs.slice(2);
  }

  if (constructorArgs) {
    console.log(`Constructor arguments: ${constructorArgs}`);
  }

  console.log(`Submitting to Etherscan (compiler ${version}, target ${target})...`);

  const guid = await verify({
    chainId,
    apiKey: opts.apiKey,
    contract,
    sourceJson: JSON.stringify(sourcifyData.stdJsonInput),
    contractName: target,
    compilerVersion: version,
    constructorArgs,
  });

  if (guid === VerificationStatus.ALREADY_VERIFIED) {
    console.log("Contract is already verified on Etherscan");
    return;
  }

  console.log(`Waiting for verification result (GUID: ${guid})...`);

  const result = await waitForResult(chainId, opts.apiKey, guid);

  if (result === VerificationStatus.SUCCESS) {
    console.log("Successfully verified contract on Etherscan!");
  } else {
    throw new Error(`Verification failed: ${result}`);
  }
}

program
  .name("sourcify-to-etherscan")
  .description("Import Sourcify verified contracts to Etherscan")
  .version("2.0.0")
  .argument("<contract>", "contract address to verify")
  .requiredOption("-c, --chain <chain>", "chain ID or network name (e.g. 1, mainnet, sepolia)")
  .option("-k, --api-key <key>", "Etherscan API key (or set ETHERSCAN_API_KEY env var)", process.env.ETHERSCAN_API_KEY)
  .option("-a, --constructor-args <args>", "ABI-encoded constructor arguments (auto-detected from Sourcify if available)")
  .option("--exact-only", "reject partial Sourcify matches")
  .action(async (contract: string, opts) => {
    if (!opts.apiKey) {
      console.error("Error: Etherscan API key is required. Use -k or set ETHERSCAN_API_KEY env var.");
      process.exit(1);
    }
    try {
      await main(contract, opts);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Error: ${message}`);
      process.exit(1);
    }
  });

program.parse();
