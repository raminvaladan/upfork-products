"use client";

import { MailPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormat } from "@/hooks/use-format";
import { latency } from "@/mock/api/core";
import { useDb } from "@/store/hooks";
import { currentStaff } from "@/store/selectors";

const FREQ = ["daily", "weekly", "monthly"] as const;
const TIMES = ["07:00", "08:00", "09:00", "23:30"];

/** "Schedule email": the full flow of setting up a recurring report e-mail, ending in a simulated toast. */
export function ScheduleDialog({ reportName }: { reportName: string }) {
  const t = useTranslations("reports.schedule");
  const tc = useTranslations("common");
  const fmt = useFormat();
  const me = useDb((d) => currentStaff(d));
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [freq, setFreq] = useState<(typeof FREQ)[number]>("weekly");
  const [time, setTime] = useState("08:00");
  const [format, setFormat] = useState<"pdf" | "csv">("pdf");
  const [busy, setBusy] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const save = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, latency()));
    setBusy(false);
    setOpen(false);
    toast.success(tc("demo.simulatedToast", { action: t("toast", { report: reportName, when: t(`when.${freq}`, { time: fmt.digits(time) }), email: email.trim() }) }));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o && !email) setEmail(me?.email ?? "");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <MailPlus />
          <span className="hidden lg:inline">{t("button")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description", { report: reportName })}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-1">
          <div className="grid gap-1.5">
            <Label htmlFor="schedule-email">{t("email")}</Label>
            <Input id="schedule-email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("emailPlaceholder")} aria-invalid={!!email && !valid} />
          </div>
          <div className="grid gap-1.5">
            <Label>{t("frequency")}</Label>
            <Segmented fill label={t("frequency")} value={freq} onChange={setFreq} options={FREQ.map((f) => ({ value: f, label: t(`freq.${f}`) }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>{t("time")}</Label>
              <Select value={time} onValueChange={setTime}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMES.map((x) => (
                    <SelectItem key={x} value={x}>
                      {fmt.digits(x)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>{t("format")}</Label>
              <Segmented fill label={t("format")} value={format} onChange={setFormat} options={[{ value: "pdf", label: "PDF" }, { value: "csv", label: "CSV" }]} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {tc("actions.cancel")}
          </Button>
          <Button onClick={save} disabled={!valid || busy}>
            {busy ? tc("states.saving") : t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
