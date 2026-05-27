import { ContactForm } from "@/components/ContactForm";
import { PageHero } from "@/components/PageHero";
import { StoreBlock } from "@/components/StoreBlock";
import { VkContactButton } from "@/components/VkContactButton";
import { brand } from "@/data/brand";
import { TrackedAnchor } from "@/components/TrackedLink";

export const metadata = { title: "Контакты" };

export default function ContactsPage() {
  const { links, store } = brand;

  return (
    <>
      <PageHero
        title="Контакты"
        subtitle="Заказы и вопросы — через сообщения сообщества ВКонтакте"
      />
      <div className="mx-auto max-w-6xl px-4 py-12 grid gap-12 lg:grid-cols-2">
        <div>
          <div className="rounded-2xl border border-[#0077FF]/30 bg-blue-50/50 p-6">
            <h2 className="font-semibold text-lg text-linen-900">Основной канал связи</h2>
            <p className="mt-2 text-sm text-linen-600">{brand.communication.note}</p>
            <div className="mt-4">
              <VkContactButton trackLabel="contacts_hero" />
            </div>
          </div>

          <h2 className="mt-10 font-semibold text-lg text-linen-900">Также</h2>
          <ul className="mt-4 space-y-3 text-linen-700">
            <li>
              Телефон магазина:{" "}
              <TrackedAnchor channel="phone" href={links.phone} className="text-sage-700 underline">
                {links.phoneDisplay}
              </TrackedAnchor>
              {store.contactName && ` (${store.contactName})`}
            </li>
            <li>
              <TrackedAnchor
                channel="wildberries"
                href={links.wildberries}
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-700 underline"
              >
                Wildberries
              </TrackedAnchor>
            </li>
            <li>
              <TrackedAnchor
                channel="ozon"
                href={links.ozon}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 underline"
              >
                Ozon
              </TrackedAnchor>
            </li>
          </ul>

          <div className="mt-10">
            <ContactForm />
          </div>
        </div>
        <div>
          <StoreBlock compact />
        </div>
      </div>
    </>
  );
}
