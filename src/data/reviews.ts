export type Review = {
  id: string;
  author: string;
  text: string;
  source?: "vk" | "wb" | "ozon";
  highlight?: boolean;
};

export const reviews: Review[] = [
  {
    id: "1",
    author: "Юлия",
    text: "Спасибо за такое шикарное качество! Я в восторге!!! И котикам, конечно, нравится!",
    source: "vk",
    highlight: true,
  },
  {
    id: "2",
    author: "Евгений",
    text: "Спасибо огромное. Качество товаров очень хорошее.",
    source: "vk",
    highlight: true,
  },
  {
    id: "3",
    author: "Покупатель",
    text: "Просматриваю вашу страницу и надеюсь купить — ассортимент впечатляет.",
    source: "vk",
  },
  {
    id: "4",
    author: "Постоянный клиент",
    text: "Подушки уже есть две — беру ещё, очень довольна.",
    source: "vk",
    highlight: true,
  },
  {
    id: "5",
    author: "Гость магазина",
    text: "В магазине на Красных рядах можно всё потрогать и выбрать размер скатерти.",
    source: "vk",
  },
];
