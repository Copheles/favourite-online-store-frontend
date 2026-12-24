import { posModules, type PosModule } from "@/constants/posModules";
import { isSuperAdminRole, type Role } from "@/types/auth";

function isSuperAdminOnlyModule(module: PosModule): boolean {
  const roles = module.roles;
  return (
    roles?.includes("super_admin") === true &&
    !roles.some((entry) => entry !== "super_admin")
  );
}

/**
 * Module visibility:
 * - super_admin: all tiles including User/Branch management.
 * - owner | co_owner | admin | staff | monitor: business modules only (no super_admin-only tiles).
 * - monitor: same as above except Sale (/sale) is excluded from posModules roles.
 */
export function getVisiblePosModules(role: Role | undefined): PosModule[] {
  if (isSuperAdminRole(role)) {
    return posModules;
  }

  return posModules.filter(
    (module) =>
      !isSuperAdminOnlyModule(module) &&
      (!module.roles || module.roles.includes(role ?? "staff")),
  );
}
