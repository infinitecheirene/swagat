export type SpiceLevel = "Mild" | "Medium" | "Spicy" | "Customizable";

export type MenuItem = {
  id?: number | string;
  name: string;
  description: string;
  price: number;
  image?: string;
  slug?: string;
  fullDescription?: string;
  discountedPrice?: number;
  isSwagatFavorite?: boolean;
  isSpicy?: boolean;
  veganOption?: boolean;
  spiceLevel?: SpiceLevel;
  allergens?: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  ogImage?: string;
};

export type MenuCategory = {
  title: string;
  slug: string;
  items: MenuItem[];
};

export type SelectedDish = MenuItem & {
  category: string;
};

export const formatPrice = (price: number) =>
  `₱${price.toLocaleString("en-PH")}`;

export const slugifyDishName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const canonicalDishUrl = (slug: string) => {
  const siteUrl = (
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");
  return slug ? `${siteUrl}/menu/${slug}` : "";
};
