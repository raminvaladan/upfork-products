"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Direction } from "radix-ui";
import { useState, type ReactNode } from "react";
import { ConfirmHost } from "@/components/domain/confirm";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeSync } from "@/hooks/use-theme";
import { DataBoot } from "./data-boot";
import { ToasterHost } from "./toaster-host";
import { LookSync } from "./look-sync";
import { PwaRegister } from "./pwa";
import { SimulationBoot } from "./simulation-boot";

export function Providers({ children, locale }: { children: ReactNode; locale: string }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { mutations: { retry: 0 } } }));
  const dir = locale === "fa" ? "rtl" : "ltr";
  return (
    <>
      <ThemeSync />
      <Direction.Provider dir={dir}>
        <QueryClientProvider client={queryClient}>
          <NuqsAdapter>
            <TooltipProvider delayDuration={250}>
              <DataBoot />
              <SimulationBoot />
              <LookSync />
              <PwaRegister />
              {children}
              <ConfirmHost />
              <ToasterHost dir={dir} />
            </TooltipProvider>
          </NuqsAdapter>
        </QueryClientProvider>
      </Direction.Provider>
    </>
  );
}
