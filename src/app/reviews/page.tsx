import { PageHero } from "@/components/PageHero";
import { ReviewsSection } from "@/components/ReviewsSection";
import { brand } from "@/data/brand";
import { TrackedAnchor } from "@/components/TrackedLink";

export const metadata = { title: "Отзывы" };

export default function ReviewsPage() {
  return (
    <>
      <PageHero
        title="Отзывы"
        subtitle="Мнения покупателей из ВКонтакте и магазина"
      />
      <ReviewsSection />
      <div className="mx-auto max-w-6xl px-4 pb-16 text-center">
        <p className="text-linen-600">
          Оставить отзыв можно в сообществе{" "}
          <TrackedAnchor
            channel="vk"
            href={brand.links.vk}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sage-700 underline"
          >
            ВКонтакте
          </TrackedAnchor>
          — за отзыв действует скидка на следующий заказ.
        </p>
      </div>
    </>
  );
}
