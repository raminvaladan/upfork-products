import type { Action, Resource, Role, SpecialPermission } from "@/mock/types";

/** True when the role may perform `action` on `resource`. No role (signed out) may do nothing. */
export function can(role: Role | undefined, resource: Resource, action: Action = "view"): boolean {
  if (!role) return false;
  return role.permissions[resource]?.includes(action) ?? false;
}

export function canSpecial(role: Role | undefined, perm: SpecialPermission): boolean {
  return !!role?.special.includes(perm);
}
