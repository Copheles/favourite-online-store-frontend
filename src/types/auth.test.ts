import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getVisiblePosModules } from "@/lib/accessControl";
import {
  canAccessOwnerIntegrationRole,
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
    assert.equal(canAccessOwnerIntegrationRole("co_owner"), false);
  });

  it("hides owner integration module from co_owner", () => {
    const modules = getVisiblePosModules("co_owner");
    assert.equal(modules.some((m) => m.id === "ownerIntegration"), false);
    assert.equal(modules.some((m) => m.id === "sale"), true);
    assert.equal(modules.some((m) => m.id === "userManagement"), false);
  });
});

describe("owner integration module visibility", () => {
  it("shows owner integration for owner and super_admin", () => {
    for (const role of ["owner", "super_admin"] as const) {
      assert.equal(canAccessOwnerIntegrationRole(role), true);
      assert.equal(
        getVisiblePosModules(role).some((m) => m.id === "ownerIntegration"),
        true,
      );
    }
  });

  it("hides owner integration from co_owner, admin, staff, and monitor", () => {
    for (const role of ["co_owner", "admin", "staff", "monitor"] as const) {
      assert.equal(canAccessOwnerIntegrationRole(role), false);
      assert.equal(
        getVisiblePosModules(role).some((m) => m.id === "ownerIntegration"),
        false,
      );
    }
  });
});