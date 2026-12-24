import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  registerBranchSwitchDirtyChecker,
  shouldConfirmBranchSwitch,
} from "@/lib/branchSwitchRisk";

describe("branchSwitchRisk", () => {
  it("skips confirmation when no cart or dirty forms are registered", () => {
    assert.equal(shouldConfirmBranchSwitch(), false);
  });

  it("requires confirmation when a dirty form checker is registered", () => {
    const unregister = registerBranchSwitchDirtyChecker(() => true);
    try {
      assert.equal(shouldConfirmBranchSwitch(), true);
    } finally {
      unregister();
    }
    assert.equal(shouldConfirmBranchSwitch(), false);
  });
});