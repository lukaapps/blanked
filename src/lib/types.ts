export type SpaceType =
  | "Restaurant"
  | "Bar"
  | "Cafe"
  | "Event"
  | "Retail"
  | "Market"
  | "Kitchen only";

export type Review = {
  author: string;
  authorRole: string;
  rating: number; // 1–5
  date: string;
  text: string;
};

export type Space = {
  id?: string; // Supabase uuid; absent on mock data
  landlordId?: string | null;
  slug: string;
  name: string;
  suburb: string;
  type: SpaceType;
  capacity: number;
  sqft: number;
  dailyRate: number;
  damageDeposit?: number; // refundable; defaults to $500
  cleaningFee?: number; // per booking; defaults to $0
  weeklyRate?: number;
  monthlyRate?: number;
  minBookingDuration: string;
  description: string;
  whatCanYouDo: string;
  availability?: string;
  amenities: string[];
  kitchenFacilities: string[];
  equipmentIncluded: string[];
  images: string[];
  featured?: boolean;
  spaceRules: string[];
  reviews: Review[];
};

export type EventStatus = "Available" | "Selling Fast" | "Sold Out";

export type Event = {
  id?: string; // Supabase uuid; absent on mock data
  slug: string;
  name: string;
  chefSlug: string;
  spaceSlug: string;
  date: string;
  time: string;
  suburb: string;
  price: number | "Free";
  status: EventStatus;
  images: string[];
  description: string;
  ticketUrl: string;
};

// Full-bleed image at the top of a talent profile. "photo" fills the frame and
// can be a dish or a portrait; "logo" sits whole and centred on white.
export type TalentHero = {
  src: string;
  kind?: "photo" | "logo"; // defaults to "photo"
  crop?: string; // Tailwind object-position class, e.g. "object-[50%_20%]"
};

export type Chef = {
  slug: string;
  name: string;
  role: string;
  bio: string;
  quote: string;
  cuisine?: string;
  statement?: string; // one short line, shown large on the profile
  publishedAt?: string; // ISO date the profile went live
  portrait: string; // 3:4
  hero?: TalentHero; // falls back to the first gallery photo, then the portrait
  gallery?: string[]; // food photography, in display order
  instagram: string;
  spaceTypePreferences: string[];
  locationPreferences: string[];
  featured?: boolean;
};
