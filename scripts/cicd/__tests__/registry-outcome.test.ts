import { describe, expect, it, vi } from "vitest";

import {
  classifyView,
  describeFailure,
  releaseVersion,
} from "../registry-outcome.js";
import type { CommandResult, RegistryCommands } from "../registry-outcome.js";

const identity = { name: "example", version: "1.2.3" };

const result = (
  status: number | null,
  stdout = "",
  stderr = ""
): CommandResult => ({ stderr, stdout, status });

// Error shape from npm 12.2.3 view.js and output-error.js.
const npmError = (code: string, summary: string): CommandResult =>
  result(1, JSON.stringify({ error: { code, summary, detail: "" } }));

const published = result(0, JSON.stringify(["1.2.3"]));
const absent = npmError("E404", "No match found for version 1.2.3");
const denied = npmError("E403", "403 Forbidden");
const conflict = result(1, "", "npm error code E409\n");

const stageListOf = (version: string): CommandResult =>
  result(0, JSON.stringify([{ packageName: "example", version }]));

const runner = (overrides: Partial<RegistryCommands> = {}) => ({
  stage: vi.fn<RegistryCommands["stage"]>(overrides.stage ?? (() => result(0))),
  stageList: vi.fn<RegistryCommands["stageList"]>(
    overrides.stageList ?? (() => result(0, "[]"))
  ),
  view: vi.fn<RegistryCommands["view"]>(overrides.view ?? (() => absent)),
});

describe("npm view classification", () => {
  it("recognises an exact published version", () => {
    expect(classifyView(published, identity)).toStrictEqual({
      _tag: "Published",
    });
    expect(classifyView(result(0, '"1.2.3"'), identity)).toStrictEqual({
      _tag: "Published",
    });
  });

  it("recognises a confirmed missing version", () => {
    expect(classifyView(absent, identity)).toStrictEqual({ _tag: "Missing" });
  });

  it.each([
    ["transport failure", npmError("ECONNRESET", "network request failed")],
    ["access failure", denied],
    ["generic 404", npmError("E404", "Not Found - GET registry/example")],
    ["another version", npmError("E404", "No match found for version 9.9.9")],
    ["a different published version", result(0, '"9.9.9"')],
    ["malformed JSON", result(1, "{not json")],
    ["empty success", result(0)],
    ["unexpected exit", result(2, absent.stdout)],
    ["no exit status", result(null)],
  ])("fails the lookup on %s", (_name, command) => {
    expect(classifyView(command, identity)).toMatchObject({
      _tag: "LookupFailed",
      operation: "view",
      status: command.status,
    });
  });
});

describe("releasing a version", () => {
  it("skips a published version", () => {
    const commands = runner({ view: () => published });

    expect(releaseVersion(identity, commands)._tag).toBe("Published");
    expect(commands.stage).not.toHaveBeenCalled();
  });

  it("stages an absent version once", () => {
    const commands = runner();

    expect(releaseVersion(identity, commands)._tag).toBe("ConfirmedStaged");
    expect(commands.stage).toHaveBeenCalledOnce();
  });

  it("never stages after a failed lookup", () => {
    const commands = runner({ view: () => denied });

    expect(releaseVersion(identity, commands)._tag).toBe("LookupFailed");
    expect(commands.stage).not.toHaveBeenCalled();
  });

  it("accepts a conflict when this version is listed as staged", () => {
    const commands = runner({
      stage: () => conflict,
      stageList: () => stageListOf("1.2.3"),
    });

    expect(releaseVersion(identity, commands)._tag).toBe("ConfirmedStaged");
  });

  it("accepts a conflict when this version is now published", () => {
    const commands = runner({ stage: () => conflict });
    commands.view.mockReturnValueOnce(absent).mockReturnValueOnce(published);

    expect(releaseVersion(identity, commands)._tag).toBe("Published");
  });

  it.each([
    ["another version is staged", stageListOf("1.2.2")],
    ["the token cannot list stages", denied],
    ["the stage list is malformed", result(0, "nope")],
  ])("fails an ambiguous conflict when %s", (_name, listed) => {
    const commands = runner({
      stage: () => conflict,
      stageList: () => listed,
    });

    expect(releaseVersion(identity, commands)).toStrictEqual({
      _tag: "StageFailed",
      code: "E409",
      status: 1,
    });
  });
});

const messageFor = (stderr: string): string => {
  const commands = runner({ stage: () => result(1, "", stderr) });
  const outcome = releaseVersion(identity, commands);

  if (outcome._tag !== "StageFailed") {
    throw new Error(`Unexpected outcome ${outcome._tag}`);
  }

  return describeFailure(identity, outcome);
};

describe("failure messages", () => {
  it("tells the operator how to resolve an unverified conflict", () => {
    expect(messageFor("npm error code E409\nprivate detail\n")).toBe(
      "npm stage failed for example@1.2.3 (status 1, code E409). The conflict could not be verified. Inspect the staged versions of example and confirm version 1.2.3. Approve it only if it is the intended release, then rerun the workflow."
    );
  });

  it("keeps other stage failures free of conflict guidance", () => {
    expect(messageFor("npm error code E403\nprivate detail\n")).toBe(
      "npm stage failed for example@1.2.3 (status 1, code E403)"
    );
  });
});
