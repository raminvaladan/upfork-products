/**
 * The demo page round the hero: everything below the fold, in one place. All of it is PLACEHOLDER content — the
 * claims, numbers, people and links are invented for the demo; replace them with your shop's own.
 */
import type { IconName } from "../hero/icons";

export const siteConfig = {
  inspection: {
    kicker: "The inspection",
    title: ["Four checks.", "No exceptions."],
    lede: "Before anything reaches the shelf it passes the same four checks — and the same very particular cat. Most of what we are sent never makes it.",
    link: { label: "Read the full protocol", href: "/inspection" },
    status: "Passed",
    seal: "APPROVED · COMMANDER & CO. · QUALITY OFFICE · ",
    steps: [
      { title: "Sourced", text: "We visit the makers, read the batch records and buy the first case with our own money.", icon: "factory" },
      { title: "Vet-reviewed", text: "A licensed vet reads every label, every ingredient and every claim on the bag.", icon: "stethoscope" },
      { title: "Field-tested", text: "A panel of very opinionated pets lives with it for a month. They are not polite.", icon: "paw" },
      { title: "Approved", text: "Only then does it get the stamp, and a place on a shelf you can trust.", icon: "stamp" },
    ] satisfies { title: string; text: string; icon: IconName }[],
  },

  // PLACEHOLDER — replace with real data.
  stats: [
    { value: 91, decimals: 0, suffix: "%", label: "of what we are sent never reaches the shelf" },
    { value: 4.8, decimals: 1, suffix: "", label: "average rating across approved picks" },
    { value: 2140, decimals: 0, suffix: "", label: "products inspected this year" },
    { value: 30, decimals: 0, suffix: "-day", label: "happy-pet returns, no questions asked" },
  ],

  needs: {
    kicker: "Shop by need",
    title: "Whatever they need,",
    titleAccent: "already inspected.",
    box: {
      tag: "Subscription",
      title: "The monthly box",
      text: "Food, litter and the next toy they will destroy, on a schedule you set and can pause any time.",
      cta: { label: "Build a box", href: "/subscriptions" },
      items: [
        { name: "Salmon kibble", price: "$34", icon: "fish" },
        { name: "Clumping litter", price: "$19.50", icon: "sprout" },
        { name: "Feather wand", price: "$12", icon: "feather" },
      ] satisfies { name: string; price: string; icon: IconName }[],
      saving: "Save 10% on every box",
    },
    vet: {
      tag: "Vet Desk",
      title: "Ask a vet, usually within the hour",
      question: "Is grain-free food right for my kitten?",
      answer: "Usually there is no need. What matters more is protein quality and the right calcium balance for growth.",
      who: "The vet on duty",
      status: "On call now",
      cta: { label: "Ask a question", href: "/vet-desk" },
    },
    nutrition: {
      tag: "Nutrition, decoded",
      title: "Labels you can actually read",
      rows: [
        { label: "Protein", value: 38 },
        { label: "Fat", value: 18 },
        { label: "Fibre", value: 3 },
        { label: "Moisture", value: 10 },
      ],
      cta: { label: "How we read labels", href: "/nutrition" },
    },
    fresh: {
      tag: "New this week",
      title: "Just passed inspection",
      cta: { label: "See what is new", href: "/shop/new" },
    },
  },

  report: {
    kicker: "The Commander's report",
    title: "Get the monthly report.",
    text: "New approvals, quiet recalls and everything he rejected, with his reasons. One email a month, never more.",
    placeholder: "you@example.com",
    button: "Subscribe",
    note: "No spam. Unsubscribe in one click.",
    success: "You are on the list. The next report lands on the 1st.",
    invalid: "That address does not look right yet.",
    label: "Email address",
  },

  footer: {
    tagline: "Inspected, approved, delivered.",
    blurb: "Food, gear and care for cats, dogs and every small boss at home, each one passed by the toughest critic we know.",
    columns: [
      { title: "Shop", links: ["Cats", "Dogs", "Birds", "Fish", "Small pets"] },
      { title: "Help", links: ["Delivery", "Returns", "Vet Desk", "Contact us"] },
      { title: "Company", links: ["About", "The inspection", "Careers", "Press"] },
    ],
    social: ["Instagram", "TikTok", "YouTube"],
    legal: ["Privacy", "Terms", "Cookies"],
    copyright: "© 2026 Commander & Co. Placeholder brand: replace with yours.",
  },
};

export type SiteConfig = typeof siteConfig;
