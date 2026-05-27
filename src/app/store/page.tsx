import Image from "next/image";
import { PageHeader } from "@/components/PageHeader";
import { StoreBlock } from "@/components/StoreBlock";
import { brand } from "@/data/brand";
import { Container } from "@/components/ui/Container";

export const metadata = { title: "Магазин в Костроме" };

const storePhoto =
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&q=80";

export default function StorePage() {
  const { store } = brand;

  return (
    <>
      <PageHeader
        eyebrow="Кострома"
        title={`Магазин «${store.name}»`}
        subtitle="Приезжайте на Красные ряды — посмотрите и выберите текстиль лично"
        breadcrumbs={[
          { label: "Главная", href: "/" },
          { label: "Магазин" },
        ]}
      />
      <StoreBlock compact />
      <Container className="py-12 md:py-16">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
          <div>
            <h2 className="font-serif text-2xl md:text-3xl text-linen-900">Что вас ждёт</h2>
            <ul className="mt-8 space-y-5">
              {store.highlights.map((h, i) => (
                <li key={h} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-600 text-sm font-medium text-white">
                    {i + 1}
                  </span>
                  <span className="pt-1 text-linen-700 leading-relaxed">{h}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-image">
              <Image
                src={storePhoto}
                alt="Интерьер текстильного магазина"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-linen-900/40 to-transparent" />
              <p className="absolute bottom-4 left-4 right-4 text-sm text-white/95">
                Замените на фото витрины «Дом да Лен» на Красных рядах
              </p>
            </div>
            <div className="rounded-2xl border border-linen-200 bg-linen-50/80 p-6">
              <h3 className="font-serif text-lg text-linen-900">Как добраться</h3>
              <p className="mt-2 text-linen-700">{store.address}</p>
              <p className="mt-3 text-sm text-linen-600 leading-relaxed">
                Магазин на Красных рядах — в историческом торговом квартале Костромы.
                Удобно совместить с прогулкой по центру.
              </p>
              <p className="mt-4 text-sm font-medium text-linen-700">
                Режим: {store.hours}
              </p>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}
