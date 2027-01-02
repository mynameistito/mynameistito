import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { Schema } from "effect";

import { parsePackageManifest } from "./package-manifest.js";
import type { PackageManifest } from "./package-manifest.js";
import { releaseVersion } from "./registry-outcome.js";
import type { CommandResult } from "./registry-outcome.js";

type DependencyField =
  | "dependencies"
  | "devDependencies"
  | "optionalDependencies"
  | "peerDependencies";

type DependencyMap = Record<string, string>;

const manifestFilename = "package.json";
const DependencyMapSchema = Schema.Record(Schema.String, Schema.String);

const RootManifestSchema = Schema.Struct({
  catalog: Schema.optional(DependencyMapSchema),
  catalogs: Schema.optional(Schema.Record(Schema.String, DependencyMapSchema)),
});

const parseRootManifest = Schema.decodeUnknownSync(
  Schema.fromJsonString(RootManifestSchema)
);

const rootManifest = parseRootManifest(readFileSync(manifestFilename, "utf-8"));

const resolveCatalog = (dependencies: DependencyMap): DependencyMap =>
  Object.fromEntries(
    Object.entries(dependencies).map(([name, value]) => {
      if (!value.startsWith("catalog:")) {
        return [name, value];
      }

      const catalogName = value.slice("catalog:".length);

      const catalog = catalogName
        ? rootManifest.catalogs?.[catalogName]
        : rootManifest.catalog;

      const version = catalog?.[name];

      if (version === undefined || version.length === 0) {
        throw new Error(
          `Missing catalog entry for ${catalogName || "default"}:${name}`
        );
      }

      return [name, version];
    })
  );

const resolveManifestCatalog = (manifest: PackageManifest): void => {
  const dependencyFields: DependencyField[] = [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
    "peerDependencies",
  ];

  for (const field of dependencyFields) {
    const dependencies = manifest[field];

    if (dependencies !== undefined) {
      manifest[field] = resolveCatalog(dependencies);
    }
  }
};

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

const hasPendingChangesets = readdirSync(".changeset").some((file) => {
  if (!file.endsWith(".md")) {
    return false;
  }

  const content = readFileSync(path.join(".changeset", file), "utf-8");

  return /^['"][^'"]+['"]\s*:\s*(?:patch|minor|major)$/mu.test(content);
});

if (hasPendingChangesets) {
  console.log("Pending Changesets found; waiting for the version PR");
  process.exit(0);
}

const parseCommandFailure = Schema.decodeUnknownSync(
  Schema.Struct({
    status: Schema.optional(Schema.NullOr(Schema.Number)),
    stderr: Schema.optional(Schema.NullOr(Schema.String)),
    stdout: Schema.optional(Schema.NullOr(Schema.String)),
  })
);

const runNpm = (
  args: readonly string[],
  options: { cwd?: string; stdout: "inherit" | "pipe" }
): CommandResult => {
  try {
    const stdout = execFileSync(npmCommand, args, {
      cwd: options.cwd,
      encoding: "utf-8",
      stdio: ["ignore", options.stdout, "pipe"],
    });

    return { status: 0, stderr: "", stdout: stdout ?? "" };
  } catch (error) {
    const failure = parseCommandFailure(error);

    return {
      status: failure.status ?? null,
      stderr: failure.stderr ?? "",
      stdout: failure.stdout ?? "",
    };
  }
};

const publishStage = (packageDirectory: string): CommandResult => {
  const stagedDirectory = mkdtempSync(path.join(tmpdir(), "mynameistito-"));

  try {
    cpSync(packageDirectory, stagedDirectory, { recursive: true });
    const packageManifestPath = path.join(stagedDirectory, manifestFilename);

    const packageManifest = parsePackageManifest(
      readFileSync(packageManifestPath, "utf-8")
    );

    resolveManifestCatalog(packageManifest);
    writeFileSync(
      packageManifestPath,
      `${JSON.stringify(packageManifest, null, 2)}\n`,
      "utf-8"
    );

    return runNpm(
      [
        "stage",
        "publish",
        "--access",
        "public",
        "--tag",
        "latest",
        "--provenance",
        "--ignore-scripts",
      ],
      { cwd: stagedDirectory, stdout: "inherit" }
    );
  } finally {
    rmSync(stagedDirectory, { force: true, recursive: true });
  }
};

const stagePackage = (directory: { name: string }): void => {
  const packageDirectory = path.join("packages", directory.name);

  const manifest = parsePackageManifest(
    readFileSync(path.join(packageDirectory, manifestFilename), "utf-8")
  );

  const packageSpec = `${manifest.name}@${manifest.version}`;

  const outcome = releaseVersion(manifest, {
    stage: () => {
      console.log(`Staging ${packageSpec} with npm latest`);

      return publishStage(packageDirectory);
    },
    stageList: () =>
      runNpm(["stage", "list", manifest.name, "--json"], { stdout: "pipe" }),
    view: () =>
      runNpm(
        [
          "view",
          packageSpec,
          "version",
          "--json",
          "--prefer-online",
          "--min-release-age=0",
        ],
        { stdout: "pipe" }
      ),
  });

  if (outcome._tag === "Published") {
    console.log(`${packageSpec} is already published`);

    return;
  }

  if (outcome._tag === "ConfirmedStaged") {
    console.log(`${packageSpec} is staged`);

    return;
  }

  const diagnostics =
    outcome._tag === "Missing"
      ? ""
      : ` (status ${outcome.status}, code ${outcome.code ?? "unknown"})`;

  const operation =
    outcome._tag === "LookupFailed" ? `npm ${outcome.operation}` : "npm stage";

  throw new Error(`${operation} failed for ${packageSpec}${diagnostics}`);
};

for (const directory of readdirSync("packages", { withFileTypes: true })) {
  if (directory.isDirectory()) {
    stagePackage(directory);
  }
}
