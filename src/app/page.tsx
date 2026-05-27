import Link from "next/link";
import { CareSection } from "@/components/CareSection";
import { Hero } from "@/components/Hero";
import { ProductCard } from "@/components/ProductCard";
import { PurchaseChannels } from "@/components/PurchaseChannels";
import { ReviewsSection } from "@/components/ReviewsSection";
import { StoreBlock } from "@/components/StoreBlock";
import { ValuesStrip } from "@/components/ValuesStrip";
import { brand } from "@/data/brand";
import { products, featuredSlugs } from "@/data/products";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export default function HomePage() {
  const featured = featuredSlugs
    .map((slug) => products.find((p) => p.slug === slug))
    .filter(Boolean);

  return (
    <>
      <Hero />
      <ValuesStrip />
      <StoreBlock />
      <PurchaseChannels />

      <section className="py-14 md:py-16">
        <Container>
          <SectionHeading
            eyebrow="Каталог"
            title="Популярные товары"
            description="Лён и хлопок для дома — одеяла, текстиль, пледы"
            action={
              <Link href="/catalog" className="text-sm link-underline">
                Весь каталог →
              </Link>
            }
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => p && <ProductCard key={p.slug} product={p} />)}
          </div>
        </Container>
      </section>

      <ReviewsSection limit={3} />

      <section className="py-14 md:py-16">
        <Container>
          <div className="surface-frosted p-8 md:p-10 md:flex md:items-center md:justify-between gap-8">
            <div className="max-w-xl">
              <p className="eyebrow">О бренде</p>
              <h2 className="mt-2 font-serif text-2xl md:text-3xl text-linen-900">
                Производство в Костроме
              </h2>
              <p className="mt-4 text-linen-600 leading-relaxed">{brand.about.story}</p>
            </div>
            <Link href="/about" className="shrink-0 mt-6 md:mt-0 inline-flex link-underline">
              Читать историю →
            </Link>
          </div>
        </Container>
      </section>

      <CareSection />
    </>
  );
}
