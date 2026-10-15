"use client";

import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";
import { contact } from "@/lib/aptwork/data/site";
import { gsap } from "@/lib/aptwork/gsap";
import { ContactForm } from "./ContactForm";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';

/**
 * "Talk to sales" dialog: the page blurs behind it and the panel scales in. Focus is trapped while it
 * is open, Escape and the backdrop close it, and focus returns to the button that opened it.
 */
export function ContactModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const lenis = useLenis();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (isOpen) {
      lastFocus.current = document.activeElement as HTMLElement;
      document.documentElement.classList.add("modal-open");
      lenis?.stop();
      gsap.killTweensOf([backdropRef.current, contentRef.current]);
      gsap
        .timeline()
        .to(backdropRef.current, { opacity: 1, duration: reduced ? 0.2 : 0.7, ease: reduced ? "none" : "power3.out" }, 0)
        .fromTo(
          contentRef.current,
          { opacity: 0, scale: reduced ? 1 : 0.8 },
          { opacity: 1, scale: 1, duration: reduced ? 0.2 : 0.7, ease: reduced ? "none" : "power3.out" },
          0,
        );
      const first = root.querySelector<HTMLElement>("input, button[data-close]");
      window.setTimeout(() => first?.focus({ preventScroll: true }), 50);

      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        } else if (e.key === "Tab") {
          const nodes = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null);
          if (!nodes.length) return;
          const firstNode = nodes[0];
          const lastNode = nodes[nodes.length - 1];
          if (e.shiftKey && document.activeElement === firstNode) {
            e.preventDefault();
            lastNode.focus();
          } else if (!e.shiftKey && document.activeElement === lastNode) {
            e.preventDefault();
            firstNode.focus();
          }
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }

    gsap.killTweensOf([backdropRef.current, contentRef.current]);
    gsap
      .timeline({
        onComplete: () => {
          document.documentElement.classList.remove("modal-open");
          lenis?.start();
          lastFocus.current?.focus?.({ preventScroll: true });
        },
      })
      .to(backdropRef.current, { opacity: 0, duration: reduced ? 0.2 : 0.5, ease: reduced ? "none" : "power2.in" }, 0)
      .to(contentRef.current, { opacity: 0, scale: reduced ? 1 : 0.8, duration: reduced ? 0.2 : 0.5, ease: reduced ? "none" : "power2.in" }, 0);
  }, [isOpen, onClose, lenis]);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-title"
      data-lenis-prevent
      inert={!isOpen}
      className={`fixed inset-0 z-[9999] ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      <button
        ref={backdropRef}
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={onClose}
        style={{ opacity: 0 }}
        className="absolute inset-0 cursor-pointer border-0 bg-black/30 backdrop-blur-lg"
      />
      <div
        ref={contentRef}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        style={{ opacity: 0, transform: "scale(0.8)" }}
        className="relative z-[1] flex h-[100svh] w-full items-center justify-center px-[4vw] max-md:px-4"
      >
        <div className="thin-scroll relative max-h-[86svh] w-full max-w-[75vw] overflow-y-auto overscroll-contain rounded-[2vw] border border-white/10 bg-night/70 p-[3vw] text-white shadow-[0_60px_120px_-40px_#000] backdrop-blur-xl max-lg:max-w-[88vw] max-lg:p-8 max-md:max-w-full max-md:rounded-3xl max-md:p-6">
          <span className="pointer-events-none absolute -top-[40%] -left-[10%] h-[80%] w-[60%] rounded-full bg-fire-600/25 blur-[100px]" aria-hidden />
          <div className="absolute top-[2vw] right-[2vw] z-10 max-lg:top-6 max-lg:right-6 max-md:top-4 max-md:right-4">
            <button
              type="button"
              data-close
              onClick={onClose}
              aria-label={contact.close}
              className="group bg-fire relative flex size-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full max-lg:size-11 max-md:size-10"
            >
              <span className="absolute z-[2] h-0.5 w-4 rotate-45 rounded-full bg-white transition-transform duration-500 ease-in-out group-hover:rotate-[225deg] max-md:w-3" />
              <span className="absolute z-[2] h-0.5 w-4 -rotate-45 rounded-full bg-white transition-transform duration-500 ease-in-out group-hover:rotate-[135deg] max-md:w-3" />
            </button>
          </div>
          <div className="relative grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-[3vw] pt-[3vw] max-lg:grid-cols-1 max-lg:gap-8 max-lg:pt-10">
            <div>
              <h2 id="contact-title" className="text-[4.4vw] leading-[1.05] tracking-[-0.04em] max-lg:text-[6vw] max-md:text-[9vw]">
                {contact.title}
              </h2>
              <p className="mt-[1.2vw] max-w-sm text-[1.1vw] leading-relaxed font-light text-white/75 max-lg:mt-3 max-lg:text-[2.4vw] max-md:text-[4vw]">{contact.subtitle}</p>
            </div>
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
