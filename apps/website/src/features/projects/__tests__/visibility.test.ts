import { describe, expect, it } from "vitest";

import { isProjectVisible } from "@/features/projects/project";

describe("project visibility", () => {
  it("shows non-archived projects by default", () => {
    expect(isProjectVisible({ archived: false })).toBe(true);
  });

  it("hides archived projects by default", () => {
    expect(isProjectVisible({ archived: true })).toBe(false);
  });

  it("allows explicitly showing an archived project", () => {
    expect(isProjectVisible({ archived: true, showInProjects: true })).toBe(
      true
    );
  });

  it("allows explicitly hiding a non-archived project", () => {
    expect(isProjectVisible({ archived: false, showInProjects: false })).toBe(
      false
    );
  });
});
