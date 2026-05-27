import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { VkContactButton } from "@/components/VkContactButton";
import { brand } from "@/data/brand";
import { TrackedAnchor } from "@/components/TrackedLink";
import { Container } from "@/components/ui/Container";

export const metadata = { title: "Как купить" };

const channels = [
  {
    title: "Wildberries",
    description: "Доставка по России, оплата и возврат по правилам площадки.",
    accent: "border-purple-200 bg-gradient-to-br from-purple-50/80 to-white",
    linkClass: "text-purple-700",
    channel: "wildberries" as const,
    href: brand.links.wildberries,
    label: "Перейти на WB →",
  },
  {
    title: "Ozon",
    description: "Удобно, если вы привыкли покупать на Ozon.",
    accent: "border-blue-200 bg-gradient-to-br from-blue-50/60 to-white",
    linkClass: "text-blue-600",
    channel: "ozon" as const,
    href: brand.links.ozon,
    label: "Перейти на Ozon →",
  },
  {
    title: "ВКонтакте",
    description:
      "Заказ из постов, уточнение наличия, нестандартные размеры — через сообщения сообщества.",
    accent: "border-[#0077FF]/25 bg-gradient-to-br from-blue-50/50 to-white",
    vk: true,
  },
  {
    title: "Магазин в Костроме",
    description: brand.store.address,
    accent: "border-sage-200 bg-gradient-to-br from-sage-50 to-white",
    store: true,
  },
];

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
      <PageHeader
        eyebrow="Покупка"
        title="Как купить"
        subtitle="Маркетплейсы, магазин в Костроме или заказ через VK"
        breadcrumbs={[
          { label: "Главная", href: "/" },
          { label: "Как купить" },
        ]}
      />
      <Container className="py-12 md:py-16">
        <div className="grid gap-5 sm:grid-cols-2">
          {channels.map((ch) => (
            <div
              key={ch.title}
              className={`rounded-2xl border p-6 md:p-7 shadow-card transition hover:shadow-lift ${ch.accent}`}
            >
              <h2 className="font-serif text-xl text-linen-900">{ch.title}</h2>
              <p className="mt-2 text-sm text-linen-600 leading-relaxed">{ch.description}</p>
              {ch.vk && (
                <div className="mt-5">
                  <VkContactButton label="Написать в VK" trackLabel="delivery_page" />
                </div>
              )}
              {ch.channel && ch.href && (
                <TrackedAnchor
                  channel={ch.channel}
                  href={ch.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-5 inline-block text-sm font-medium hover:underline ${ch.linkClass}`}
                >
                  {ch.label}
                </TrackedAnchor>
              )}
              {ch.store && (
                <Link
                  href="/store"
                  className="mt-5 inline-block text-sm font-medium text-sage-700 link-underline"
                >
                  Подробнее о магазине →
                </Link>
              )}
            </div>
          ))}
        </div>

        <div className="mt-16 md:mt-20">
          <h2 className="font-serif text-2xl md:text-3xl text-linen-900">Частые вопросы</h2>
          <dl className="mt-8 divide-y divide-linen-200/80 rounded-2xl border border-linen-200 bg-white overflow-hidden">
            {faq.map((item) => (
              <div key={item.q} className="px-6 py-5 md:px-8 md:py-6">
                <dt className="font-medium text-linen-900">{item.q}</dt>
                <dd className="mt-2 text-sm text-linen-600 leading-relaxed">{item.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </>
  );
}
