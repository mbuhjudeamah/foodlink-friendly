import { describe, expect, it } from "vitest";
import { homeForRole, nextCollectionStatus, primaryRole } from "./foodlink";

describe("workflow rules", () => {
  it("approved moves to collected, then completed", () => {
    expect(nextCollectionStatus("approved")).toBe("collected");
    expect(nextCollectionStatus("collected")).toBe("completed");
    expect(nextCollectionStatus("completed")).toBeNull();
    expect(nextCollectionStatus("pending")).toBeNull();
  });
  it("each role lands on its own dashboard", () => {
    expect(homeForRole("donor")).toBe("/donor");
    expect(homeForRole("organization")).toBe("/org");
    expect(homeForRole("admin")).toBe("/admin");
    expect(primaryRole(["organization", "admin"])).toBe("admin");
  });
});
