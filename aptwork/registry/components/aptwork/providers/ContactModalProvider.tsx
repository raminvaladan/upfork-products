"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

const ContactModal = dynamic(() => import("@/components/aptwork/modal/ContactModal").then((m) => m.ContactModal), {
  ssr: false,
});

type Ctx = { openModal: () => void };
const ContactModalContext = createContext<Ctx | null>(null);

/** Owns the "Talk to sales" dialog. It is only loaded the first time somebody opens it. */
export function ContactModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  const openModal = useCallback(() => {
    setHasMounted(true);
    setIsOpen(true);
  }, []);
  const closeModal = useCallback(() => setIsOpen(false), []);
  const value = useMemo(() => ({ openModal }), [openModal]);

  return (
    <ContactModalContext.Provider value={value}>
      {children}
      {hasMounted && <ContactModal isOpen={isOpen} onClose={closeModal} />}
    </ContactModalContext.Provider>
  );
}

export function useContactModal(): Ctx {
  const ctx = useContext(ContactModalContext);
  if (!ctx) throw new Error("useContactModal must be used inside <ContactModalProvider>");
  return ctx;
}
