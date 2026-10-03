import type { CommunityHeroProps } from "@/components/crowdwall-hero";

/* Demo portraits from Unsplash (free to use under the Unsplash License), cropped to 4:3 around the face.
   Swap in photos of your own community: a path in public/ or any image URL works. */
const unsplash = (photo: string) => `https://images.unsplash.com/${photo}?w=320&h=240&fit=crop&crop=faces&auto=format&q=70`;

export const crowdwallPhotos = [
  { src: unsplash("photo-1494790108377-be9c29b29330"), alt: "Woman with long dark hair laughing, in a red top" },
  { src: unsplash("photo-1554454188-f84071b1695f"), alt: "Man in glasses laughing outdoors" },
  { src: unsplash("photo-1689600944138-da3b150d9cb8"), alt: "Woman with dark hair smiling outdoors" },
  { src: unsplash("photo-1500648767791-00dcc994a43e"), alt: "Man with dark hair and a soft smile" },
  { src: unsplash("photo-1611432579699-484f7990b127"), alt: "Woman with short natural hair smiling, in a white top" },
  { src: unsplash("photo-1622124549569-734d5a66859d"), alt: "Man in glasses with his hand on his chin" },
  { src: unsplash("photo-1573497491765-dccce02b29df"), alt: "Woman with natural curly hair smiling, in a yellow patterned top" },
  { src: unsplash("photo-1595211877493-41a4e5f236b3"), alt: "Man in glasses smiling, in a black top" },
  { src: unsplash("photo-1574842537689-5407308d37bb"), alt: "Woman with a dark bob in a white shirt" },
  { src: unsplash("photo-1758685734511-4f49ce9a382b"), alt: "Older man with glasses smiling in front of a chalkboard" },
  { src: unsplash("photo-1655249493799-9cee4fe983bb"), alt: "Woman with shoulder-length dark hair in a gray sweater" },
  { src: unsplash("photo-1757744705465-ea08b0ddc38a"), alt: "Young man in a dark blue sweater laughing" },
  { src: unsplash("photo-1604904612715-47bf9d9bc670"), alt: "Woman with long hair in a gray blazer" },
  { src: unsplash("photo-1705645930353-0e335311ef20"), alt: "Man with short dark hair smiling" },
  { src: unsplash("photo-1685760259914-ee8d2c92d2e0"), alt: "Woman with auburn hair in a navy blazer smiling" },
  { src: unsplash("photo-1507003211169-0a1dd7228f2d"), alt: "Man with a short beard smiling broadly" },
  { src: unsplash("photo-1615538785945-6625ccdb4b25"), alt: "Woman with red hair and glasses in a red jacket" },
  { src: unsplash("photo-1617386124435-9eb3935b1e11"), alt: "Man with a beard in a black hoodie" },
  { src: unsplash("photo-1595085610978-b5e35eb24dcf"), alt: "Woman with long dark hair smiling warmly" },
  { src: unsplash("photo-1568602471122-7832951cc4c5"), alt: "Man with curly hair, glasses and a beard smiling" },
  { src: unsplash("photo-1619431667975-e93b820cde63"), alt: "Young woman with long dark hair outdoors" },
  { src: unsplash("photo-1790386436843-76ff0b8fcfca"), alt: "Man with a beard in a black turtleneck" },
  { src: unsplash("photo-1609436132311-e4b0c9370469"), alt: "Woman with long dark hair looking at the camera" },
  { src: unsplash("photo-1789757287443-59c4df41e6e5"), alt: "Man with a beard smiling at his desk" },
  { src: unsplash("photo-1662850886700-4ec19bd30d11"), alt: "Woman with curly hair smiling, her hand in her hair" },
  { src: unsplash("photo-1615263787251-a9a7c6c26cf1"), alt: "Young man in glasses and a gray hoodie" },
  { src: unsplash("photo-1611432579402-7037e3e2c1e4"), alt: "Woman with short natural hair in a yellow blazer" },
  { src: unsplash("photo-1692197393247-c76e1bd8f29e"), alt: "Man with a beard smiling, in a white shirt" },
  { src: unsplash("photo-1758600587815-b654d1405e83"), alt: "Woman with long dark hair smiling in front of a colorful wall" },
  { src: unsplash("photo-1656338997878-279d71d48f6e"), alt: "Older man with a gray beard smiling" },
  { src: unsplash("photo-1652471949169-9c587e8898cd"), alt: "Woman with blonde hair smiling, in a red top and black jacket" },
  { src: unsplash("photo-1522529599102-193c0d76b5b6"), alt: "Man smiling outdoors in a gray T-shirt" },
  { src: unsplash("photo-1758600587728-9bde755354ad"), alt: "Woman in glasses smiling with her arms crossed" },
  { src: unsplash("photo-1566492031773-4f4e44671857"), alt: "Man in round glasses resting his chin on his hand" },
  { src: unsplash("photo-1607746882042-944635dfe10e"), alt: "Woman with dark hair in a checked shirt, smiling softly" },
  { src: unsplash("photo-1625241152315-4a698f74ceb7"), alt: "Young man with dark hair smiling" },
  { src: unsplash("photo-1671029773094-faae1c044b40"), alt: "Woman with short bleached hair laughing outdoors" },
  { src: unsplash("photo-1600878459138-e1123b37cb30"), alt: "Man in a dark suit smiling" },
  { src: unsplash("photo-1758685848602-09e52ef9c7d3"), alt: "Woman in a lab coat and glasses in front of a blackboard" },
  { src: unsplash("photo-1544168190-79c17527004f"), alt: "Man in a light denim shirt" },
  { src: unsplash("photo-1623594675959-02360202d4d6"), alt: "Woman with her hair in a bun smiling against an orange wall" },
  { src: unsplash("photo-1622319107576-cca7c8a906f7"), alt: "Young person with curly hair and glasses smiling outdoors" },
  { src: unsplash("photo-1517256673644-36ad11246d21"), alt: "Woman in round glasses in front of a graffiti wall" },
  { src: unsplash("photo-1656337789708-cdf37b07112d"), alt: "Man with a ginger beard smiling, hand on his chin" },
  { src: unsplash("photo-1590441613122-d8777e0b4445"), alt: "Woman laughing with her hands on her cheeks" },
  { src: unsplash("photo-1603559822934-c01e9aa89708"), alt: "Bald man with a big smile" },
  { src: unsplash("photo-1627161683077-e34782c24d81"), alt: "Woman with long dark hair smiling, in a burgundy cardigan" },
  { src: unsplash("photo-1676989859871-150f3579862a"), alt: "Man with a beard in a white shirt" },
];

/** The demo's content. Spread it on the section, then change what you need: <CommunityHero {...communityHero} /> */
export const communityHero = {
  badge: "Global Network",
  title: "Join 50,000+ cognitive pioneers from 180+ countries",
  description:
    "Connect with neuroscience researchers, peak performers, and cognitive enhancement enthusiasts pushing the boundaries of human potential.",
  cta: { label: "Join Neural Network", href: "#join" },
  images: crowdwallPhotos,
} satisfies CommunityHeroProps;
