// Placeholder content for the "passport" easter egg — Parham will swap
// these in for the real deal. Keep the tone funky/personal, not a résumé.

export const passportBio = {
  fields: [
    { label: "Surname", value: "Ailia" },
    { label: "Given Name(s)", value: "Parham" },
    { label: "Nationality", value: "Chronic Overthinker" },
    { label: "Occupation", value: "Product Designer (Pixel-Pusher, Officially)" },
    { label: "Date of Birth", value: "Still Classified" },
    { label: "Place of Issue", value: "Wherever the Wi-Fi Is Strongest" },
    { label: "Issuing Authority", value: "The Internet" },
  ],
  bio:
    "If you're reading this, you've officially cleared customs into my brain. I design things for a living, obsess over the three pixels nobody else notices, and I'm fairly convinced every good interface needs a personality — kind of like every good day needs cricket in it somewhere. Welcome aboard.",
};

export type Ink = "red" | "blue" | "green" | "amber";

export const passportStamps: { label: string; note: string; rotate: number; ink: Ink }[] = [
  { label: "Cricket", note: "Obsessed. Will debate field placements uninvited.", rotate: -6, ink: "red" },
  { label: "Gaming", note: "Currently rage-quitting something, probably.", rotate: 4, ink: "blue" },
  { label: "Music", note: "Playlist as chaotic as my Figma files.", rotate: -3, ink: "green" },
  { label: "Sketching", note: "Doodles in the margins of meeting notes.", rotate: 5, ink: "amber" },
  { label: "Movies", note: "Reviews plots like a design critique.", rotate: -4, ink: "blue" },
  { label: "Coffee", note: "Fuel source. Non-negotiable.", rotate: 3, ink: "red" },
];

export const passportTravel: { place: string; note: string; rotate: number; ink: Ink }[] = [
  { place: "Dubai, UAE", note: "Entry Granted", rotate: -5, ink: "blue" },
  { place: "Istanbul, Türkiye", note: "Approved", rotate: 4, ink: "red" },
  { place: "London, UK", note: "Stamped", rotate: -3, ink: "green" },
  { place: "Bali, Indonesia", note: "Cleared", rotate: 5, ink: "amber" },
];

export const passportShows: { title: string; rating: number }[] = [
  { title: "Some Sci-Fi Show", rating: 4 },
  { title: "A Sitcom Rewatch, Take 47", rating: 5 },
  { title: "That One Anime Everyone Warned Me About", rating: 3 },
  { title: "A Documentary I Half-Watched", rating: 4 },
];
