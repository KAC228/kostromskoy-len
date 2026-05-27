import { brand } from "@/data/brand";
import { Container } from "./ui/Container";

export function ValuesStrip() {
  return (
    <section className="border-y border-linen-200/80 bg-white/60 scroll-mt-20">
      <Container className="py-5 md:py-6">
        <ul className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:pb-0">
          {brand.values.map((value) => (
            <li
              key={value}
              className="flex min-w-[220px] shrink-0 snap-start items-start gap-3 rounded-xl border border-linen-200/80 bg-linen-50/80 px-4 py-3 md:min-w-0"
            >
              <span
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-700"
                aria-hidden
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <span className="text-sm text-linen-700 leading-snug">{value}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
