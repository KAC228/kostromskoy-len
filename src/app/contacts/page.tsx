import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/PageHeader";
import { StoreBlock } from "@/components/StoreBlock";
import { VkContactButton } from "@/components/VkContactButton";
import { brand } from "@/data/brand";
import { TrackedAnchor } from "@/components/TrackedLink";
import { Container } from "@/components/ui/Container";

export const metadata = { title: "Контакты" };

export default function ContactsPage() {
  const { links, store } = brand;

  return (
    <>
      <PageHeader
        eyebrow="Связь"
        title="Контакты"
        subtitle="Заказы и вопросы — через сообщения сообщества ВКонтакте"
        breadcrumbs={[
          { label: "Главная", href: "/" },
          { label: "Контакты" },
        ]}
      />
      <Container className="py-12 md:py-16">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="space-y-8">
            <div className="rounded-2xl border border-[#0077FF]/20 bg-gradient-to-br from-blue-50/60 to-white p-6 md:p-8 shadow-card">
              <p className="eyebrow !text-[#0077FF]">Основной канал</p>
              <h2 className="mt-2 font-serif text-2xl text-linen-900">ВКонтакте</h2>
              <p className="mt-3 text-sm text-linen-600 leading-relaxed">
                {brand.communication.note}
              </p>
              <div className="mt-6">
                <VkContactButton trackLabel="contacts_hero" />
              </div>
            </div>

            <div className="rounded-2xl border border-linen-200 bg-white p-6 md:p-8 shadow-card">
              <h2 className="font-serif text-xl text-linen-900">Также</h2>
              <ul className="mt-5 space-y-4 text-linen-700">
                <li className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                  <span className="text-sm text-linen-500 shrink-0">Телефон</span>
                  <TrackedAnchor channel="phone" href={links.phone} className="font-medium text-sage-700 hover:underline">
                    {links.phoneDisplay}
                  </TrackedAnchor>
                  {store.contactName && (
                    <span className="text-linen-500 text-sm">({store.contactName})</span>
                  )}
                </li>
                <li className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                  <span className="text-sm text-linen-500 shrink-0">Wildberries</span>
                  <TrackedAnchor
                    channel="wildberries"
                    href={links.wildberries}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-purple-700 hover:underline"
                  >
                    Открыть магазин на WB
                  </TrackedAnchor>
                </li>
                <li className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                  <span className="text-sm text-linen-500 shrink-0">Ozon</span>
                  <TrackedAnchor
                    channel="ozon"
                    href={links.ozon}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-blue-600 hover:underline"
                  >
                    Открыть магазин на Ozon
                  </TrackedAnchor>
                </li>
              </ul>
            </div>

            <ContactForm />
          </div>
          <div>
            <StoreBlock compact />
          </div>
        </div>
      </Container>
    </>
  );
}
