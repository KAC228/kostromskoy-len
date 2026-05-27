const COLOR_MAP: Record<string, string> = {
  белый: "#faf8f5",
  молочный: "#f3efe8",
  беж: "#e6ddd0",
  бежевый: "#e6ddd0",
  серый: "#b8a088",
  "серо-голубой": "#c9d7c9",
  пудра: "#e4c9b4",
  зелёный: "#5a7a5a",
  зеленый: "#5a7a5a",
  коричневый: "#7d6852",
  розовый: "#e4c9b4",
  синий: "#779677",
};

export function getColorHex(name: string): string {
  const key = name.toLowerCase().trim().split(/[\s(,—]/)[0];
  for (const [k, v] of Object.entries(COLOR_MAP)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  return "#e6ddd0";
}
