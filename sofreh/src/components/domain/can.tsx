"use client";

import { ShieldX } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Illustration } from "@/components/media/illustration";
import { resourceGroups } from "@/config/permissions";
import { useL } from "@/hooks/use-format";
import { can, canSpecial } from "@/lib/permissions";
import type { Action, Resource, SpecialPermission } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { effectiveRole } from "@/store/selectors";
import { useUi } from "@/store/ui";

/** The permission check for the current (or "viewed as") role. */
export function useCan() {
  const viewAs = useUi((s) => s.viewAs);
  const role = useDb((d) => (d.roles ? effectiveRole(d, viewAs) : undefined));
  return {
    role,
    can: (resource: Resource, action: Action = "view") => can(role, resource, action),
    special: (perm: SpecialPermission) => canSpecial(role, perm),
  };
}

/** Renders children only when allowed; otherwise `fallback` (nothing by default). */
export function Can({ resource, action = "view", children, fallback = null }: { resource: Resource; action?: Action; children: ReactNode; fallback?: ReactNode }) {
  const { can: allowed } = useCan();
  return allowed(resource, action) ? children : fallback;
}

/** The 403 view: names the missing permission and who can grant it. */
export function Forbidden({ resource, action = "view", asRole }: { resource: Resource; action?: Action; /** Preview the page as another role (the /errors gallery). */ asRole?: string }) {
  const t = useTranslations("system.forbidden");
  const tp = useTranslations("data.permission");
  const l = useL();
  const { role: mine } = useCan();
  const other = useDb((d) => (asRole ? d.roles?.[asRole] : undefined));
  const role = other ?? mine;
  const owners = useDb((d) => d.staff);
  const granters = Object.values(owners ?? {}).filter((s) => s.roleId === "role-owner" || s.roleId === "role-manager");
  return (
    <div className="mx-auto grid max-w-lg place-items-center py-16 text-center">
      <Illustration name="padlock" size={150} />
      <h1 className="mt-4 font-display text-2xl font-semibold">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("body", { role: l.t(role?.name), action: tp(action).toLocaleLowerCase(l.locale), resource: l.t(resourceGroups.flatMap((g) => g.resources).find((r) => r.id === resource)?.name) || resource })}</p>
      <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm">
        <ShieldX className="size-4 text-destructive-ink" />
        {t("ask", { names: granters.map((g) => l.name(g)).join(l.fa ? "، " : ", ") })}
      </p>
    </div>
  );
}

/** Wraps a page: shows the 403 view when the current role can't see it. */
export function Guard({ resource, action = "view", children }: { resource: Resource; action?: Action; children: ReactNode }) {
  return (
    <Can resource={resource} action={action} fallback={<Forbidden resource={resource} action={action} />}>
      {children}
    </Can>
  );
}
