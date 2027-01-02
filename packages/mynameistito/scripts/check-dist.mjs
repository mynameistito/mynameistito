import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const packageRoot = new URL("../", import.meta.url);

const manifest = JSON.parse(
  readFileSync(new URL("package.json", packageRoot), "utf-8")
);

const entry = manifest.exports["."];

const targets = [
  manifest.bin.mynameistito,
  entry.import,
  entry.types,
  // Referenced by the emitted index declarations.
  "./dist/data.d.ts",
];

for (const target of targets) {
  assert.ok(target.startsWith("./dist/"), `${target} is outside dist`);
  assert.ok(
    existsSync(fileURLToPath(new URL(target, packageRoot))),
    `Missing build output: ${target}`
  );
}

const built = await import(new URL(entry.import, packageRoot).href);

assert.ok(built.profile?.name, "Built entry does not export profile");

assert.ok(built.links?.length, "Built entry does not export links");
