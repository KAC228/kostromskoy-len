import Image from "next/image";
import { brand } from "@/data/brand";
import { Container } from "./ui/Container";
import { ButtonLink } from "./ui/Button";

const heroImage =
  "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900&q=80";

const heroHighlights = [
  "Производство в Костроме",
  "Натуральные материалы",
  "Доставка по России",
  "Заказ через VK",
];

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-linen-200/60 scroll-mt-20">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        aria-hidden
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23b8a088' fill-opacity='0.08'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />
      <Container className="relative py-14 md:py-20 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="order-2 lg:order-1 lg:col-span-7">
            <p className="eyebrow">{brand.legal.city} · с 2010-х</p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-display text-linen-900 leading-[1.0] text-balance">
              {brand.name}
            </h1>
            <p className="mt-5 text-xl sm:text-2xl text-linen-700 leading-snug max-w-xl">
              {brand.tagline}
            </p>
            <p className="mt-4 text-base sm:text-lg text-linen-600 leading-relaxed max-w-lg">
              {brand.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/catalog">Смотреть каталог</ButtonLink>
              <ButtonLink href="/store" variant="secondary">
                Магазин в Костроме
              </ButtonLink>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-5">
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="relative aspect-[4/3] sm:aspect-[3/4] overflow-hidden rounded-3xl bg-linen-100 shadow-image">
                <Image
                  src={heroImage}
                  alt="Льняной текстиль в уютном интерьере"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  priority
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 linen-divider">
          <ul className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-linen-500">
            {heroHighlights.map((item, i) => (
              <li key={item} className="flex items-center gap-3">
                {i > 0 && (
                  <span className="text-linen-300 hidden sm:inline" aria-hidden>
                    ·
                  </span>
                )}
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
