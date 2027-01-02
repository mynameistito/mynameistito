import { Option, Schema } from "effect";

/** Exit status and captured streams of one npm invocation. */
export interface CommandResult {
  readonly status: number | null;
  readonly stderr: string;
  readonly stdout: string;
}

/** The exact package version being released. */
export interface PackageIdentity {
  readonly name: string;
  readonly version: string;
}

interface Failure {
  readonly code: string | undefined;
  readonly status: number | null;
}

/** What the registry evidence proves about one package version. */
export type RegistryOutcome =
  | { readonly _tag: "Published" }
  | { readonly _tag: "Missing" }
  | { readonly _tag: "ConfirmedStaged" }
  | (Failure & {
      readonly _tag: "LookupFailed";
      readonly operation: "stage list" | "view";
    })
  | (Failure & { readonly _tag: "StageFailed" });

/** The npm operations needed to release one package version. */
export interface RegistryCommands {
  readonly stage: () => CommandResult;
  readonly stageList: () => CommandResult;
  readonly view: () => CommandResult;
}

const decodeVersion = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Union([Schema.String, Schema.Tuple([Schema.String])])
  )
);

const decodeError = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Struct({
      error: Schema.Struct({ code: Schema.String, summary: Schema.String }),
    })
  )
);

const decodeStageItems = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Array(
      Schema.Struct({ packageName: Schema.String, version: Schema.String })
    )
  )
);

/**
 * Classifies `npm view <name>@<version> version --json`.
 * Absence requires npm's exact message for a known package without the version,
 * so generic 404 and permission errors stay failures.
 *
 * @param result - The finished command.
 * @param identity - The version that was looked up.
 * @returns Published, Missing or LookupFailed.
 */
export const classifyView = (
  result: CommandResult,
  identity: PackageIdentity
): RegistryOutcome => {
  const error = Option.getOrUndefined(decodeError(result.stdout))?.error;

  if (result.status === 0) {
    const version = Option.getOrUndefined(decodeVersion(result.stdout));

    if ([version].flat()[0] === identity.version) {
      return { _tag: "Published" };
    }
  } else if (
    result.status === 1 &&
    error?.code === "E404" &&
    error.summary === `No match found for version ${identity.version}`
  ) {
    return { _tag: "Missing" };
  }

  return {
    _tag: "LookupFailed",
    code: error?.code,
    operation: "view",
    status: result.status,
  };
};

/**
 * Classifies `npm stage list <name> --json`.
 *
 * @param result - The finished command.
 * @param identity - The version to find among the staged ones.
 * @returns ConfirmedStaged, Missing or LookupFailed.
 */
const classifyStageList = (
  result: CommandResult,
  identity: PackageIdentity
): RegistryOutcome => {
  const items = Option.getOrUndefined(decodeStageItems(result.stdout));

  if (result.status !== 0 || items === undefined) {
    return {
      _tag: "LookupFailed",
      code: Option.getOrUndefined(decodeError(result.stdout))?.error.code,
      operation: "stage list",
      status: result.status,
    };
  }

  const staged = items.some(
    (item) =>
      item.packageName === identity.name && item.version === identity.version
  );

  return { _tag: staged ? "ConfirmedStaged" : "Missing" };
};

/**
 * Stages a version only when the registry confirms it is absent. A failed
 * stage succeeds only if a read-only check then finds this exact version.
 * Trusted-publishing tokens cannot run `stage list`, so in that case a
 * duplicate stage remains a failure.
 *
 * @param identity - The version being released.
 * @param commands - The npm operations.
 * @returns The final outcome for this version.
 */
export const releaseVersion = (
  identity: PackageIdentity,
  commands: RegistryCommands
): RegistryOutcome => {
  const lookup = classifyView(commands.view(), identity);

  if (lookup._tag !== "Missing") {
    return lookup;
  }

  const staged = commands.stage();

  if (staged.status === 0) {
    return { _tag: "ConfirmedStaged" };
  }

  const published = classifyView(commands.view(), identity);

  if (published._tag === "Published") {
    return published;
  }

  const listed = classifyStageList(commands.stageList(), identity);

  if (listed._tag === "ConfirmedStaged") {
    return listed;
  }

  return {
    _tag: "StageFailed",
    code: /^npm error code (?<code>\w+)$/mu.exec(staged.stderr)?.groups?.code,
    status: staged.status,
  };
};

/**
 * Builds the operator message for an unsuccessful release. Only the npm error
 * code and exit status are included, never raw command output.
 *
 * @param identity - The version being released.
 * @param outcome - The unsuccessful outcome.
 * @returns The failure message, with next steps for an unverified conflict.
 */
export const describeFailure = (
  identity: PackageIdentity,
  outcome: Exclude<
    RegistryOutcome,
    { readonly _tag: "ConfirmedStaged" | "Published" }
  >
): string => {
  const packageSpec = `${identity.name}@${identity.version}`;

  const diagnostics =
    outcome._tag === "Missing"
      ? ""
      : ` (status ${outcome.status}, code ${outcome.code ?? "unknown"})`;

  const operation =
    outcome._tag === "LookupFailed" ? `npm ${outcome.operation}` : "npm stage";

  const failure = `${operation} failed for ${packageSpec}${diagnostics}`;

  if (outcome._tag !== "StageFailed" || outcome.code !== "E409") {
    return failure;
  }

  return `${failure}. The conflict could not be verified. Inspect the staged versions of ${identity.name} and confirm version ${identity.version}. Approve it only if it is the intended release, then rerun the workflow.`;
};
