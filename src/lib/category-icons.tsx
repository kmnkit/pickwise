import {
  Camera,
  Headphones,
  BookOpen,
  Laptop,
  Smartphone,
  Watch,
  Tv,
  Gamepad2,
  ShoppingBag,
  Package,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  camera: Camera,
  headphones: Headphones,
  "book-open": BookOpen,
  laptop: Laptop,
  smartphone: Smartphone,
  watch: Watch,
  tv: Tv,
  gamepad: Gamepad2,
  "shopping-bag": ShoppingBag,
};

export function getCategoryIcon(iconName: string): LucideIcon {
  return iconMap[iconName] || Package;
}
