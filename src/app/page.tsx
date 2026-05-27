import Link from "next/link";
import { AboutTeaser } from "@/components/AboutTeaser";
import { CareSection } from "@/components/CareSection";
import { CategoryShowcase } from "@/components/CategoryShowcase";
import { FeaturedProducts } from "@/components/FeaturedProducts";
import { Hero } from "@/components/Hero";
import { PurchaseChannels } from "@/components/PurchaseChannels";
import { ReviewsSection } from "@/components/ReviewsSection";
import { StoreBlock } from "@/components/StoreBlock";
import { ValuesStrip } from "@/components/ValuesStrip";
import { products, featuredSlugs } from "@/data/products";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export default function HomePage() {
  const featured = featuredSlugs
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <>
      <Hero />
      <ValuesStrip />
      <CategoryShowcase />
      <StoreBlock />

      <section className="section-padding scroll-mt-20">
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
          <FeaturedProducts items={featured} />
        </Container>
      </section>

      <PurchaseChannels />
      <ReviewsSection limit={3} />
      <AboutTeaser />
      <CareSection />
    </>
  );
}
