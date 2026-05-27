import Link from "next/link";
import { reviews } from "@/data/reviews";
import { brand } from "@/data/brand";
import { Container } from "./ui/Container";
import { SectionHeading } from "./ui/SectionHeading";

function sourceLabel(source?: string) {
  if (source === "vk") return "ВКонтакте";
  if (source === "wb") return "Wildberries";
  if (source === "ozon") return "Ozon";
  return source ?? "";
}

export function ReviewsSection({ limit }: { limit?: number }) {
  const highlighted = reviews.filter((r) => r.highlight);
  const featured = highlighted[0] ?? reviews[0];
  const rest = limit
    ? highlighted.filter((r) => r.id !== featured?.id).slice(0, limit - 1)
    : reviews.filter((r) => r.id !== featured?.id);

  if (!featured) return null;

  return (
    <section className="py-14 md:py-16 bg-linen-100/60 border-y border-linen-200/60 scroll-mt-20">
      <Container>
        <SectionHeading
          eyebrow="Отзывы"
          title="Что говорят покупатели"
          action={
            limit ? (
              <Link href="/reviews" className="text-sm link-underline">
                Все отзывы →
              </Link>
            ) : undefined
          }
        />

        <blockquote className="mt-10 max-w-3xl">
          <span
            className="font-serif text-6xl text-terracotta-200 leading-none select-none"
            aria-hidden
          >
            «
          </span>
          <p className="mt-2 font-serif text-2xl md:text-3xl text-linen-800 leading-snug">
            {featured.text}
          </p>
          <footer className="mt-5 text-sm text-linen-500">
            <span className="font-medium text-linen-700">{featured.author}</span>
            {featured.source && (
              <span className="ml-2">— {sourceLabel(featured.source)}</span>
            )}
          </footer>
        </blockquote>

        {rest.length > 0 && (
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {rest.map((r) => (
              <blockquote
                key={r.id}
                className="surface-frosted flex flex-col p-6 h-full"
              >
                <p className="text-linen-700 leading-relaxed flex-1">{r.text}</p>
                <footer className="mt-5 pt-4 border-t border-linen-200/60 text-xs text-linen-400">
                  <span className="font-medium text-linen-800">{r.author}</span>
                  {r.source && (
                    <span className="ml-2">· {sourceLabel(r.source)}</span>
                  )}
                </footer>
              </blockquote>
            ))}
          </div>
        )}

        {limit && (
          <p className="mt-8 text-center text-sm text-linen-600">
            Оставить отзыв — в{" "}
            <a
              href={brand.links.vk}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline"
            >
              сообществе VK
            </a>
          </p>
        )}
      </Container>
    </section>
  );
}
