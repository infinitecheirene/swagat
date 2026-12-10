
export type SpiceLevel = "Mild" | "Medium" | "Spicy" | "Customizable";

export type MenuItem = {
  id?: number | string;
  name: string;
  description: string;
  price: number;
  image?: string;
  slug?: string;
  featured?: boolean;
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

export type DishDetail = {
  ingredients: string;
  spice: string;
  dietary: string;
  serving: string;
  story: string;
  allergens?: string;
};

/* ============================================================
   PRICE FORMATTER
============================================================ */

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

/* ============================================================
   MENU CATEGORIES
============================================================ */

export const categories: MenuCategory[] = [
  {
    title: "Signature Dishes",
    slug: "signature-dishes",
    items: [
      {
        name: "Chicken Biryani",
        price: 395,
        description: "Aged basmati rice, saffron, tender chicken and crispy fried onions.",
        image: "/biryani.png",
        featured: true,
      },
      {
        name: "Mutton Biryani",
        price: 595,
        description: "Slow-cooked mutton, fragrant basmati rice, mint and saffron.",
        image: "/biryani.png",
      },
      {
        name: "Vegetable Biryani",
        price: 395,
        description: "Garden vegetables, aromatic basmati rice and traditional Indian spices.",
      },
    ],
  },

  {
    title: "Appetizer",
    slug: "appetizer",
    items: [
      {
        name: "Aloo Nazarat",
        price: 420,
        description: "Spiced potato, yoghurt and tangy tamarind.",
        image: "/aloo.png",
        featured: true,
      },
      {
        name: "Dahi Puri",
        price: 420,
        description: "Crispy puri filled with yoghurt and traditional chutneys.",
      },
      {
        name: "Butte ki Pankhidiya",
        price: 420,
        description: "Sweet corn, chilli and toasted Indian spices.",
      },
    ],
  },

  {
    title: "Indian Soup",
    slug: "indian-soup",
    items: [
      {
        name: "Amritsari Paneer Tikka",
        price: 460,
        description: "Paneer, ajwain, yoghurt and charred peppers.",
      },
      {
        name: "Atishi Murg Tikka",
        price: 520,
        description: "Chicken, Kashmiri chilli, yoghurt and clay oven char.",
        image: "/tikka.png",
        featured: true,
      },
      {
        name: "Chicken Seekh Kebab",
        price: 670,
        description: "Minced chicken, ginger, herbs and roasted spices.",
        image: "/tikka.png",
      },
    ],
  },

  {
    title: "Specialities",
    slug: "specialities",
    items: [
      {
        name: "Murg Makhni",
        price: 545,
        description: "Butter chicken, tomato, cream and aromatic fenugreek.",
        image: "/murg-makhni.png",
        featured: true,
      },
      {
        name: "Murg Changezi Korma",
        price: 545,
        description: "Tender chicken, yoghurt and deeply browned onion.",
      },
      {
        name: "Murg Tikka Masala",
        price: 545,
        description: "Tandoori chicken, tomato masala and smoked spices.",
      },
    ],
  },

  {
    title: "Tandoor Specials",
    slug: "tandoor-specials",
    items: [
      {
        name: "Amritsari Paneer Tikka",
        price: 460,
        description: "Paneer marinated with ajwain and yoghurt, grilled in the tandoor.",
        featured: true,
      },
      {
        name: "Atishi Murg Tikka",
        price: 520,
        description: "Smoky chicken tikka with Kashmiri chilli and yoghurt.",
        image: "/tikka.png",
      },
      {
        name: "Chicken Seekh Kebab",
        price: 670,
        description: "Herb-seasoned minced chicken grilled over intense heat.",
        image: "/tikka.png",
      },
    ],
  },

  {
    title: "Raita, Rice and Bread",
    slug: "raita-rice-and-bread",
    items: [
      {
        name: "Chicken Biryani",
        price: 395,
        description: "Aged basmati, saffron, tender chicken and fried onion.",
        image: "/biryani.png",
      },
      {
        name: "Mutton Biryani",
        price: 595,
        description: "Slow-cooked mutton, mint, saffron and aromatic basmati.",
        image: "/biryani.png",
      },
      {
        name: "Vegetable Biryani",
        price: 395,
        description: "Garden vegetables, basmati rice and aromatic spices.",
      },
    ],
  },
];

/* ============================================================
   DISH DETAILS
============================================================ */

export const dishDetails: Record<string, DishDetail> = {
  "Aloo Nazarat": {
    ingredients: "Baby potato, yoghurt, tamarind, toasted cumin",
    spice: "Mild",
    dietary: "Vegetarian",
    serving: "2–3 guests",
    allergens: "Dairy",
    story:
      "A crisp, bright potato plate finished with tangy tamarind and cooling yoghurt.",
  },

  "Dahi Puri": {
    ingredients: "Puri, yoghurt, chickpea, mint chutney, tamarind",
    spice: "Mild",
    dietary: "Vegetarian",
    serving: "2–3 guests",
    allergens: "Dairy, wheat",
    story:
      "Classic crisp puri filled at the table for a lively mix of sweet, sour and spice.",
  },

  "Butte ki Pankhidiya": {
    ingredients: "Sweet corn, chilli, coriander, onion, lemon",
    spice: "Medium",
    dietary: "Vegetarian",
    serving: "2–3 guests",
    allergens: "Please ask our team",
    story:
      "Sweet corn brought to life with herbs, chilli and a squeeze of fresh citrus.",
  },

  "Amritsari Paneer Tikka": {
    ingredients: "Paneer, ajwain, yoghurt, peppers, spices",
    spice: "Medium",
    dietary: "Vegetarian",
    serving: "2–3 guests",
    allergens: "Dairy",
    story:
      "Paneer marinated in ajwain and yoghurt, then charred over the intense heat of the tandoor.",
  },

  "Atishi Murg Tikka": {
    ingredients: "Chicken, Kashmiri chilli, yoghurt, lime",
    spice: "Spicy",
    dietary: "Gluten-free",
    serving: "2–3 guests",
    allergens: "Dairy",
    story:
      "A smoky tandoor classic with deep Kashmiri colour and a gently lingering heat.",
  },

  "Chicken Seekh Kebab": {
    ingredients: "Minced chicken, ginger, herbs, roasted spices",
    spice: "Medium",
    dietary: "Gluten-free",
    serving: "2–3 guests",
    allergens: "Please ask our team",
    story:
      "Seasoned minced chicken grilled on skewers until smoky outside and tender within.",
  },

  "Murg Makhni": {
    ingredients: "Chicken, tomato, cream, fenugreek, butter",
    spice: "Mild",
    dietary: "Gluten-free",
    serving: "2 guests",
    allergens: "Dairy",
    story:
      "Our signature butter chicken: rich tomato, warm spice and a smooth, gently smoky finish.",
  },

  "Murg Changezi Korma": {
    ingredients: "Chicken, yoghurt, browned onion, cardamom",
    spice: "Mild",
    dietary: "Gluten-free",
    serving: "2 guests",
    allergens: "Dairy",
    story:
      "A slow, aromatic korma where yoghurt and browned onion create a deep, mellow sauce.",
  },

  "Murg Tikka Masala": {
    ingredients: "Tandoori chicken, tomato, spices, cream",
    spice: "Medium",
    dietary: "Gluten-free",
    serving: "2 guests",
    allergens: "Dairy",
    story:
      "Charred tikka folded through a vibrant tomato masala balanced with cream.",
  },

  "Chicken Biryani": {
    ingredients: "Chicken, aged basmati, saffron, fried onion",
    spice: "Medium",
    dietary: "Gluten-free",
    serving: "1–2 guests",
    allergens: "Please ask our team",
    story:
      "Aged basmati and tender chicken layered and sealed under dum until aromatic and fluffy.",
  },

  "Mutton Biryani": {
    ingredients: "Mutton, aged basmati, mint, saffron, spices",
    spice: "Medium",
    dietary: "Gluten-free",
    serving: "1–2 guests",
    allergens: "Please ask our team",
    story:
      "Slow-cooked mutton layered with fragrant basmati and saffron for a richly spiced biryani.",
  },

  "Vegetable Biryani": {
    ingredients: "Garden vegetables, basmati, saffron, fried onion",
    spice: "Medium",
    dietary: "Vegetarian · Gluten-free",
    serving: "1–2 guests",
    allergens: "Please ask our team",
    story:
      "Seasonal vegetables and fragrant basmati cooked together over a gentle dum.",
  },
};

/* ============================================================
   HELPERS
============================================================ */

export const isVegetarian = (name: string) =>
  dishDetails[name]?.dietary.includes("Vegetarian") ?? false;
