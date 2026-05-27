import Link from "next/link";
import { brand } from "@/data/brand";
import { TrackedAnchor } from "./TrackedLink";
import { VkContactButton } from "./VkContactButton";
import { Container } from "./ui/Container";
import { SectionHeading } from "./ui/SectionHeading";
import { ButtonLink } from "./ui/Button";

const channels = [
  {
    num: "01",
    accent: "bg-[#0077FF]",
    title: "ВКонтакте",
    description: "Заказ, размеры и наличие — в сообщениях сообщества",
    type: "vk" as const,
  },
  {
    num: "02",
    accent: "bg-purple-400",
    title: "Wildberries и Ozon",
    description: "Доставка по России, привычная оплата на маркетплейсе",
    type: "marketplace" as const,
  },
  {
    num: "03",
    accent: "bg-sage-400",
    title: "Магазин в Костроме",
    description: "Приехать на Красные ряды, посмотреть и купить на месте",
    type: "store" as const,
  },
];

export function PurchaseChannels() {
  return (
    <section className="section-padding bg-linen-50/40 border-y border-linen-200/50 scroll-mt-20">
      <Container>
        <SectionHeading
          eyebrow="Покупка"
          title="Три способа купить"
          description="Офлайн, маркетплейсы или личное общение в VK — выберите удобный вариант"
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {channels.map((ch) => (
            <article
              key={ch.num}
              className="flex flex-col rounded-2xl border border-linen-200 bg-white p-7 transition-all duration-200 hover:border-sage-300 hover:shadow-lift"
            >
              <div className={`mb-5 h-1 w-12 rounded-full ${ch.accent}`} />
              <span className="font-serif text-4xl text-linen-300 leading-none">{ch.num}</span>
              <h3 className="mt-3 font-serif text-xl text-linen-900">{ch.title}</h3>
              <p className="mt-2 flex-1 text-sm text-linen-600 leading-relaxed">
                {ch.description}
              </p>
              <div className="mt-6">
                {ch.type === "vk" && (
                  <VkContactButton
                    label="Написать в VK"
                    trackLabel="purchase_channels"
                    className="w-full justify-center !rounded-full"
                  />
                )}
                {ch.type === "marketplace" && (
                  <div className="flex flex-col gap-2">
                    <TrackedAnchor
                      channel="wildberries"
                      href={brand.links.wildberries}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex justify-center rounded-full bg-purple-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-purple-800 transition active:scale-[0.98]"
                    >
                      Wildberries
                    </TrackedAnchor>
                    <TrackedAnchor
                      channel="ozon"
                      href={brand.links.ozon}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex justify-center rounded-full border border-linen-200 bg-white px-5 py-2.5 text-sm font-medium text-blue-600 hover:bg-linen-50 transition active:scale-[0.98]"
                    >
                      Ozon
                    </TrackedAnchor>
                  </div>
                )}
                {ch.type === "store" && (
                  <ButtonLink href="/store" variant="secondary" className="w-full">
                    Маршрут и адрес
                  </ButtonLink>
                )}
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-linen-500">
          Подробнее о доставке и оплате — на странице{" "}
          <Link href="/delivery-and-payment" className="link-underline">
            Как купить
          </Link>
        </p>
      </Container>
    </section>
  );
}
