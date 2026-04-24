import { navigation, type NavItem } from "@/content/_navigation";

export type NavLocation = {
  group: string;
  current: NavItem;
  prev: NavItem | null;
  next: NavItem | null;
};

const flat: Array<{ group: string; item: NavItem }> = navigation.flatMap(
  (g) => g.items.map((item) => ({ group: g.label, item })),
);

export function findNavEntry(slug: string): NavLocation | null {
  const idx = flat.findIndex((e) => e.item.slug === slug);
  if (idx === -1) return null;
  return {
    group: flat[idx].group,
    current: flat[idx].item,
    prev: idx > 0 ? flat[idx - 1].item : null,
    next: idx < flat.length - 1 ? flat[idx + 1].item : null,
  };
}
