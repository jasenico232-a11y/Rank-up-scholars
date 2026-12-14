/** Names for wearable items, from content/cosmetics.json. */
import cosmetics from "../../../content/cosmetics.json";

export type ItemCategory = "top" | "head" | "extra" | "shoe";
export type Item = { id: string; cat: ItemCategory; v: string; n: string; p?: number; career?: string };

export const ITEMS = cosmetics.items as Item[];

export const itemName = (cat: ItemCategory, v: string) => ITEMS.find((i) => i.cat === cat && i.v === v)?.n ?? v;
