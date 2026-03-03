export enum VerificationStatus {
  FAILED = "Fail - Unable to verify",
  SUCCESS = "Pass - Verified",
  PENDING = "Pending in queue",
  ALREADY_VERIFIED = "Contract source code already verified",
}

export interface StandardJsonInput {
  language: string;
  sources: Record<string, { content: string }>;
  settings: Record<string, unknown>;
}

export interface SourcifyCompilation {
  language: string;
  compiler: string;
  compilerVersion: string;
  compilerSettings: Record<string, unknown>;
  name: string;
  fullyQualifiedName: string;
}

export interface SourcifyContract {
  // Always-present fields
  match: "exact_match" | "partial_match";
  creationMatch: string;
  runtimeMatch: string;
  chainId: string;
  address: string;
  // Requested via fields param
  stdJsonInput: StandardJsonInput;
  compilation: SourcifyCompilation;
  creationBytecode?: {
    transformationValues?: {
      constructorArguments?: string;
    };
  };
}
