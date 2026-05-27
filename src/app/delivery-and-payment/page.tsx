import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { VkContactButton } from "@/components/VkContactButton";
import { brand } from "@/data/brand";
import { TrackedAnchor } from "@/components/TrackedLink";

export const metadata = { title: "Как купить" };

const faq = [
  {
    q: "Где посмотреть весь ассортимент?",
    a: "На сайте в каталоге — с карточки товара можно перейти на Wildberries, Ozon или написать в VK.",
  },
  {
    q: "Можно заказать нестандартный размер скатерти?",
    a: "Да — напишите в личные сообщения сообщества ВКонтакте. Многие размеры доступны под заказ.",
  },
  {
    q: "Как ухаживать за льняным одеялом?",
    a: "Стирка до 40°C, деликатный режим. Подробнее — на странице товара и в разделе «О нас».",
  },
  {
    q: "Есть ли доставка?",
    a: "Через Wildberries и Ozon — по всей России. В Костроме — покупка в магазине на Красных рядах.",
  },
];

export default function DeliveryPage() {
  return (
    <>
      <PageHero
        title="Как купить"
        subtitle="Маркетплейсы, магазин в Костроме или заказ через VK"
      />
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-linen-200 p-6 bg-white">
            <h2 className="font-semibold text-lg">Wildberries</h2>
            <p className="mt-2 text-sm text-linen-600">
              Доставка по России, оплата и возврат по правилам площадки.
            </p>
            <TrackedAnchor
              channel="wildberries"
              href={brand.links.wildberries}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block text-purple-700 font-medium hover:underline"
            >
              Перейти на WB →
            </TrackedAnchor>
          </div>
          <div className="rounded-2xl border border-linen-200 p-6 bg-white">
            <h2 className="font-semibold text-lg">Ozon</h2>
            <p className="mt-2 text-sm text-linen-600">
              Аналогично WB — удобно, если вы привыкли покупать на Ozon.
            </p>
            <TrackedAnchor
              channel="ozon"
              href={brand.links.ozon}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block text-blue-600 font-medium hover:underline"
            >
              Перейти на Ozon →
            </TrackedAnchor>
          </div>
          <div className="rounded-2xl border border-[#0077FF]/30 p-6 bg-blue-50/40 lg:col-span-1">
            <h2 className="font-semibold text-lg">ВКонтакте</h2>
            <p className="mt-2 text-sm text-linen-600">
              Заказ из постов, уточнение наличия, нестандартные размеры — только
              через сообщения сообщества.
            </p>
            <div className="mt-4">
              <VkContactButton
                label="Написать в VK"
                trackLabel="delivery_page"
                className="!text-sm !py-2"
              />
            </div>
          </div>
          <div className="rounded-2xl border border-sage-200 p-6 bg-sage-50">
            <h2 className="font-semibold text-lg">Магазин в Костроме</h2>
            <p className="mt-2 text-sm text-linen-600">{brand.store.address}</p>
            <Link
              href="/store"
              className="mt-4 inline-block text-sage-700 font-medium hover:underline"
            >
              Подробнее о магазине →
            </Link>
          </div>
        </div>

        <h2 className="mt-16 font-serif text-2xl text-linen-900">Частые вопросы</h2>
        <dl className="mt-6 space-y-6">
          {faq.map((item) => (
            <div key={item.q}>
              <dt className="font-semibold text-linen-900">{item.q}</dt>
              <dd className="mt-1 text-linen-600">{item.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
