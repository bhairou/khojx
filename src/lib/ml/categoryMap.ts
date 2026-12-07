import type { ItemCategory } from "@/lib/constants";

const LABEL_TO_CATEGORY: Record<string, ItemCategory> = {
  backpack: "Bags & Accessories",
  handbag: "Bags & Accessories",
  suitcase: "Bags & Accessories",
  umbrella: "Bags & Accessories",
  "cell phone": "Electronics",
  laptop: "Electronics",
  keyboard: "Electronics",
  mouse: "Electronics",
  remote: "Electronics",
  tv: "Electronics",
  clock: "Electronics",
  headphones: "Electronics",
  charger: "Electronics",
  calculator: "Electronics",
  earbuds: "Electronics",
  book: "Books & Notes",
  notebook: "Books & Notes",
  bottle: "Sports & Gear",
  cup: "Other",
  "sports ball": "Sports & Gear",
  "tennis racket": "Sports & Gear",
  "baseball bat": "Sports & Gear",
  skateboard: "Sports & Gear",
  bicycle: "Sports & Gear",
  tie: "Clothing",
  hat: "Clothing",
  shoe: "Clothing",
  wallet: "Keys & Wallets",
  keys: "Keys & Wallets",
  keychain: "Keys & Wallets",
  "id card": "ID & Cards",
  necklace: "Bags & Accessories",
  "silver chain necklace": "Bags & Accessories",
  "silver jewelry": "Bags & Accessories",
  "gold chain": "Bags & Accessories",
  bracelet: "Bags & Accessories",
  ring: "Bags & Accessories",
  watch: "Bags & Accessories",
  jewelry: "Bags & Accessories",
};

const DISPLAY_LABELS: Record<string, string> = {
  "cell phone": "Mobile phone",
  handbag: "Bag / Wallet",
  backpack: "Backpack",
  laptop: "Laptop",
  bottle: "Bottle",
  book: "Books",
  keyboard: "Keyboard",
  mouse: "Mouse",
  suitcase: "Luggage / Bag",
  umbrella: "Umbrella",
  tie: "Clothing",
  "sports ball": "Sports gear",
};

export function mapLabelToCategory(label: string): ItemCategory {
  const normalized = label.toLowerCase().trim();
  return LABEL_TO_CATEGORY[normalized] ?? "Other";
}

export function formatDetectedLabel(label: string): string {
  const normalized = label.toLowerCase().trim();
  if (DISPLAY_LABELS[normalized]) return DISPLAY_LABELS[normalized];
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}
