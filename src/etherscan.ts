import { VerificationStatus } from "./types";

const ETHERSCAN_API = "https://api.etherscan.io/v2/api";
const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 20;

interface VerifyParams {
  chainId: number;
  apiKey: string;
  contract: string;
  sourceJson: string;
  contractName: string;
  compilerVersion: string;
  constructorArgs: string;
}

export async function verify(params: VerifyParams): Promise<string> {
  const url = new URL(ETHERSCAN_API);
  url.searchParams.set("chainid", params.chainId.toString());
  url.searchParams.set("apikey", params.apiKey);

  const body = new URLSearchParams();
  body.append("module", "contract");
  body.append("action", "verifysourcecode");
  body.append("contractaddress", params.contract);
  body.append("sourceCode", params.sourceJson);
  body.append("codeformat", "solidity-standard-json-input");
  body.append("contractname", params.contractName);
  body.append("compilerversion", params.compilerVersion);
  // NOTE: "Arguements" is Etherscan's actual API spelling (not a typo)
  body.append("constructorArguements", params.constructorArgs);

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body,
  });

  if (!res.ok) {
    throw new Error(`Etherscan API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();

  if (data.status === "0" && data.result !== VerificationStatus.ALREADY_VERIFIED) {
    throw new Error(`Etherscan verification submission failed: ${data.result}`);
  }

  return data.result;
}

export async function waitForResult(
  chainId: number,
  apiKey: string,
  guid: string
): Promise<string> {
  for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));

    const url = new URL(ETHERSCAN_API);
    url.searchParams.set("chainid", chainId.toString());
    url.searchParams.set("apikey", apiKey);
    url.searchParams.set("module", "contract");
    url.searchParams.set("action", "checkverifystatus");
    url.searchParams.set("guid", guid);

    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`Etherscan API error: ${res.status} ${res.statusText}`);
    }

    const data = await res.json();

    if (data.result !== VerificationStatus.PENDING) {
      return data.result;
    }
  }

  throw new Error(
    `Verification timed out after ${MAX_POLL_ATTEMPTS} attempts. GUID: ${guid}`
  );
}
