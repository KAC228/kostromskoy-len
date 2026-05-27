import { brand } from "@/data/brand";
import { Container } from "./ui/Container";

function ValueIcon() {
  return (
    <svg
      className="h-6 w-6 shrink-0 text-sage-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" d="M8 12l2.5 2.5L16 9" />
    </svg>
  );
}

export function ValuesStrip() {
  return (
    <section className="border-y border-linen-200/80 bg-linen-100/80 scroll-mt-20">
      <Container className="py-4">
        <ul className="flex gap-8 overflow-x-auto snap-x snap-mandatory pb-1 md:justify-center md:overflow-visible md:pb-0">
          {brand.values.map((value) => (
            <li
              key={value}
              className="flex shrink-0 snap-start items-center gap-3 text-sm text-linen-700 md:shrink"
            >
              <ValueIcon />
              <span className="whitespace-nowrap md:whitespace-normal">{value}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
