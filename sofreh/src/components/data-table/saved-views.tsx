"use client";

import { Bookmark, BookmarkPlus, Check, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useUi } from "@/store/ui";

/**
 * Named filter sets for a list page. A view is the page's query string (minus `ignore` keys such as an open
 * sheet), saved in this browser and applied by replacing the URL.
 */
export function SavedViews({ scope, ignore = [] }: { scope: string; ignore?: string[] }) {
  const t = useTranslations("common.views");
  const views = useUi((s) => s.savedViews[scope]) ?? [];
  const setUi = useUi((s) => s.set);
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const current = (() => {
    const p = new URLSearchParams(params.toString());
    for (const k of ignore) p.delete(k);
    p.sort();
    return p.toString();
  })();
  const write = (list: { name: string; query: string }[]) => setUi({ savedViews: { ...useUi.getState().savedViews, [scope]: list } });
  const save = () => {
    const n = name.trim();
    if (!n) return;
    write([...views.filter((v) => v.name !== n), { name: n, query: current }]);
    setName("");
    toast.success(t("saved", { name: n }));
  };
  const apply = (query: string) => {
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Bookmark />
          {t("label")}
          {views.length ? <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{views.length}</span> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <div className="max-h-64 overflow-y-auto p-1">
          {views.length ? (
            views.map((v) => {
              const on = v.query === current;
              return (
                <div key={v.name} className={cn("group flex items-center gap-1 rounded-md", on && "bg-accent")}>
                  <button type="button" onClick={() => apply(v.query)} className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/40">
                    <Check className={cn("size-3.5 shrink-0", on ? "opacity-100" : "opacity-0")} />
                    <span className="truncate">{v.name}</span>
                  </button>
                  <Button size="icon-sm" variant="ghost" className="opacity-60 hover:opacity-100" aria-label={t("delete")} onClick={() => write(views.filter((x) => x.name !== v.name))}>
                    <Trash2 />
                  </Button>
                </div>
              );
            })
          ) : (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">{t("none")}</p>
          )}
        </div>
        <form
          className="flex items-center gap-2 border-t p-2"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("placeholder")} aria-label={t("name")} className="h-8" />
          <Button type="submit" size="sm" disabled={!name.trim()}>
            <BookmarkPlus />
            {t("save")}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
