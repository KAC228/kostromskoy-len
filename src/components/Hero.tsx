import Image from "next/image";
import Link from "next/link";
import { brand } from "@/data/brand";
import { categories } from "@/data/categories";
import { Container } from "./ui/Container";
import { ButtonLink } from "./ui/Button";

const heroImage =
  "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200&q=85";

const stats = [
  { value: "10+", label: "лет в Костроме" },
  { value: "100%", label: "натуральные волокна" },
  { value: "3", label: "способа купить" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-linen-200/60 scroll-mt-20">
      <div className="pointer-events-none absolute inset-0 hero-texture opacity-[0.14]" aria-hidden />
      <Container className="relative py-14 md:py-20 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-14">
          <div className="order-2 lg:order-1 lg:col-span-7 animate-fade-up">
            <p className="eyebrow">{brand.legal.city} · с 2010-х</p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-[4.25rem] text-linen-900 leading-[1.02] text-balance">
              {brand.name}
            </h1>
            <p className="mt-5 text-xl sm:text-2xl text-linen-700 leading-snug max-w-xl font-serif">
              {brand.tagline}
            </p>
            <p className="mt-4 text-base text-linen-600 leading-relaxed max-w-lg">
              {brand.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/catalog">Смотреть каталог</ButtonLink>
              <ButtonLink href="/store" variant="secondary">
                Магазин в Костроме
              </ButtonLink>
            </div>
            <dl className="mt-10 grid grid-cols-3 gap-4 max-w-lg border-t border-linen-200/80 pt-8">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="font-serif text-2xl text-sage-700">{s.value}</dt>
                  <dd className="mt-0.5 text-xs text-linen-500 leading-snug">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-5 animate-fade-up [animation-delay:80ms]">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div
                className="absolute -right-3 -top-3 h-full w-full rounded-3xl border border-linen-200/90 bg-linen-100/50"
                aria-hidden
              />
              <div className="relative aspect-[4/3] sm:aspect-[3/4] overflow-hidden rounded-3xl bg-linen-200 shadow-image image-vignette">
                <Image
                  src={heroImage}
                  alt="Льняной текстиль в уютном интерьере"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  priority
                />
              </div>
              <p className="absolute -bottom-4 left-4 right-4 rounded-xl bg-white/95 px-4 py-3 text-xs text-linen-600 leading-relaxed shadow-card border border-linen-200/80 backdrop-blur-sm">
                {brand.communication.note}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-16 pt-8 linen-divider">
          <p className="text-xs font-medium uppercase tracking-wider text-linen-500 mb-4">
            Категории
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1 snap-x snap-mandatory md:flex-wrap md:overflow-visible">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/catalog?category=${cat.id}`}
                className="shrink-0 snap-start rounded-full border border-linen-200 bg-white/90 px-4 py-2 text-sm text-linen-700 transition hover:border-sage-300 hover:bg-sage-50 hover:text-sage-800"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
