import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getVisiblePosModules } from "@/lib/accessControl";
import {
  hasStoreOperatorAccessRole,
  isBusinessAdminRole,
  isCoOwnerRole,
  isOwnerOrCoOwnerRole,
  isOwnerRole,
} from "@/types/auth";

describe("co_owner frontend role helpers", () => {
  it("grants store operator access like owner but not owner-only routes", () => {
    assert.equal(isCoOwnerRole("co_owner"), true);
    assert.equal(isOwnerRole("co_owner"), false);
    assert.equal(isOwnerOrCoOwnerRole("co_owner"), true);
    assert.equal(isBusinessAdminRole("co_owner"), true);
    assert.equal(hasStoreOperatorAccessRole("co_owner"), true);
  });

  it("hides owner integration module from co_owner", () => {
    const modules = getVisiblePosModules("co_owner");
    assert.equal(modules.some((m) => m.id === "ownerIntegration"), false);
    assert.equal(modules.some((m) => m.id === "sale"), true);
    assert.equal(modules.some((m) => m.id === "userManagement"), false);
  });
});