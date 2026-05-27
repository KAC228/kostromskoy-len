import { PageHero } from "@/components/PageHero";
import { StoreBlock } from "@/components/StoreBlock";
import { brand } from "@/data/brand";

export const metadata = { title: "Магазин в Костроме" };

export default function StorePage() {
  const { store } = brand;

  return (
    <>
      <PageHero
        eyebrow="Кострома"
        title={`Магазин «${store.name}»`}
        subtitle="Приезжайте на Красные ряды — посмотрите и выберите текстиль лично"
      />
      <StoreBlock compact />
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="font-serif text-2xl text-linen-900">Что вас ждёт</h2>
        <ul className="mt-6 space-y-4">
          {store.highlights.map((h) => (
            <li key={h} className="flex gap-3 text-linen-700">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-700 text-sm">
                ✓
              </span>
              {h}
            </li>
          ))}
        </ul>

        <div className="mt-12 rounded-2xl bg-linen-100 p-6 text-linen-700">
          <h3 className="font-semibold text-linen-900">Как добраться</h3>
          <p className="mt-2">{store.address}</p>
          <p className="mt-2 text-sm">
            Магазин находится на Красных рядах — историческом торговом квартале
            Костромы. Удобно совместить с прогулкой по центру города.
          </p>
          <p className="mt-4 text-sm text-linen-600">
            Режим работы: {store.hours}
          </p>
        </div>

        <div className="mt-8 aspect-video rounded-2xl border border-dashed border-linen-300 bg-linen-100/80 flex items-center justify-center text-linen-500 text-sm text-center px-6">
          Место для фото магазина и витрины на Красных рядах
        </div>
      </div>
    </>
  );
}
