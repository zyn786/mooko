/**
 * The one fictional sample café used in every marketing mockup (owner brief 2026-12-10,
 * "Direction B: editorial"). Invented name and generic address: not a real business.
 * Display strings only; no ratings, review counts or customer stats.
 */
export const SAMPLE = {
  name: "Lantern Lane Café",
  monogram: "LL",
  category: "Café",
  city: "Lahore",
  address: "12 Garden Road, Lahore",
  hours: "9 AM – 11 PM",
  closes: "11 PM",
  wifi: "LanternLane-Guest",
  /** Sample password the Wi-Fi demo card copies. Not a real network. */
  wifiPassword: "lanternlane2026",
  description: "Slow mornings, karak chai and all-day breakfast on Garden Road.",
  url: "mooko.app/b/lantern-lane",
  categories: ["Breakfast", "Mains", "Drinks"],
} as const

export type SampleCategory = (typeof SAMPLE.categories)[number]

/**
 * Images for the mockups: flat SVG illustrations in /public/marketing/ (owner 2026-12-11: "put
 * any images or use SVGs"). Swap in real photos later by changing these paths.
 */
export const SAMPLE_PHOTOS = {
  cover: "/marketing/cover.svg",
  logo: "/marketing/logo.svg",
} as const

export type SampleDish = {
  name: string
  note: string
  category: SampleCategory
  price: string
  /** Regular (compare-at) price, struck through, when discounted. */
  was?: string
  /** Percent off, shown as a lime pill. */
  off?: number
  soldOut?: boolean
  /** Dish image path; dishes without one show a neutral tile with a fork icon. */
  photo?: string
}

/** Six plausible dishes: one 20% discount, one sold out (to show both features). */
export const SAMPLE_DISHES: SampleDish[] = [
  {
    name: "Masala Omelette Toast",
    note: "Two eggs, green chilli, sourdough",
    category: "Breakfast",
    price: "850",
    photo: "/marketing/dish-omelette.svg",
  },
  {
    name: "Chicken Tikka Sandwich",
    note: "Mint mayo, pickled onion",
    category: "Breakfast",
    price: "1,150",
    photo: "/marketing/dish-sandwich.svg",
  },
  {
    name: "Garden Caesar Salad",
    note: "Romaine, parmesan, croutons",
    category: "Mains",
    price: "1,248",
    was: "1,560",
    off: 20,
    photo: "/marketing/dish-caesar.svg",
  },
  {
    name: "Chicken Corn Soup",
    note: "Slow-cooked, white pepper",
    category: "Mains",
    price: "690",
    soldOut: true,
    photo: "/marketing/dish-soup.svg",
  },
  { name: "Iced Spanish Latte", note: "Double shot, condensed milk", category: "Drinks", price: "790", photo: "/marketing/dish-latte.svg" },
  { name: "Karak Chai", note: "Cardamom, slow-brewed", category: "Drinks", price: "350", photo: "/marketing/dish-chai.svg" },
]

/** The dish the "live sync" visual marks sold out. */
export const SOLD_OUT_DISH = SAMPLE_DISHES.find((d) => d.soldOut)!

/** Sample analytics for the dashboard mockup, labelled "Sample data for a fictional café". */
export const SAMPLE_KPIS = [
  { label: "Visitors", value: "1,284" },
  { label: "Scans", value: "932" },
  { label: "Menu views", value: "1,047" },
  { label: "Wi-Fi shown", value: "418" },
] as const
export const SAMPLE_BARS = [38, 52, 44, 61, 57, 72, 86]
