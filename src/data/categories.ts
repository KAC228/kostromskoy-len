export type CategoryId =
  | "bedding"
  | "blankets"
  | "table"
  | "decor"
  | "towels"
  | "socks";

export const categories: {
  id: CategoryId;
  name: string;
  description: string;
}[] = [
  {
    id: "bedding",
    name: "Одеяла и подушки",
    description: "Льняные одеяла и подушки для здорового сна",
  },
  {
    id: "blankets",
    name: "Пледы и покрывала",
    description: "Муслин, стёганые пледы с бахромой",
  },
  {
    id: "table",
    name: "Столовый текстиль",
    description: "Скатерти, салфетки, комплекты",
  },
  {
    id: "decor",
    name: "Декор",
    description: "Декоративные наволочки и аксессуары",
  },
  {
    id: "towels",
    name: "Полотенца",
    description: "Махровые полотенца из хлопка",
  },
  {
    id: "socks",
    name: "Носки и мелочи",
    description: "Костромские носочки и прочее",
  },
];
