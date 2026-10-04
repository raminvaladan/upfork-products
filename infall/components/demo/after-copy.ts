// The demos' words after the dive. A plain module (not a client one), so server pages can hand them over.

export type AfterHeroCopy = {
  eyebrow: string;
  title: string;
  /** The end of the title, set in the accent italic. */
  highlight: string;
  features: { title: string; text: string }[];
};

/** Each demo's words after the dive. */
export const afterCopy: Record<"infall" | "launch" | "studio", AfterHeroCopy> = {
  infall: {
    eyebrow: "Past the horizon",
    title: "Every answer arrives",
    highlight: "with its source.",
    features: [
      {
        title: "Pulls in everything",
        text: "Docs, repositories, tickets and threads, kept in step as they change. Nothing to export, nothing to tag.",
      },
      {
        title: "Answers in a second",
        text: "Ask in plain words. Every answer comes with the line it came from, so you can check it in one click.",
      },
      {
        title: "Stays yours",
        text: "It runs in your cloud, and every answer respects who could read the source in the first place.",
      },
    ],
  },
  launch: {
    eyebrow: "What we're building",
    title: "One question,",
    highlight: "everything you know.",
    features: [
      { title: "Early access", text: "The first thousand names on the list get in a month before everyone else." },
      { title: "Founding price", text: "Half price for the first year, kept for as long as you stay." },
      { title: "A say in it", text: "Monthly calls with the team while we build, and your requests at the top of the pile." },
    ],
  },
  studio: {
    eyebrow: "Selected work",
    title: "Made to be",
    highlight: "looked at twice.",
    features: [
      { title: "Launches", text: "Films, sites and the first week of noise for products going out into the world." },
      { title: "Products", text: "Interfaces with motion that explains itself, from the first sketch to the last pixel." },
      { title: "Brands", text: "Identities that hold up in a favicon and on the side of a building." },
    ],
  },
};
