import { SourcifyContract } from "./types";

const SOURCIFY_API = "https://sourcify.dev/server";

export async function fetchContract(
  chainId: number,
  address: string
): Promise<SourcifyContract> {
  const fields = [
    "stdJsonInput",
    "compilation",
    "creationBytecode.transformationValues",
  ].join(",");

  const url = `${SOURCIFY_API}/v2/contract/${chainId}/${address}?fields=${fields}`;
  const res = await fetch(url);

  if (res.status === 404) {
    throw new Error(
      `Contract ${address} is not verified on Sourcify for chain ${chainId}`
    );
  }
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Sourcify API error: ${res.status} ${res.statusText} - ${body}`);
  }

  return res.json();
}
