import Link from "next/link";
import { brand } from "@/data/brand";
import { VkIcon } from "./icons/LinenIcon";
import { TrackedAnchor } from "./TrackedLink";
import { Container } from "./ui/Container";

export function Footer() {
  const { store, links, legal } = brand;

  return (
    <footer className="mt-auto">
      <div className="bg-sage-800 text-white">
        <Container className="flex flex-col items-start gap-6 py-12 md:flex-row md:items-center md:justify-between">
          <p className="max-w-md font-serif text-2xl leading-snug text-white/95">
            Натуральный текстиль от костромских мастеров
          </p>
          <TrackedAnchor
            channel="vk"
            href={links.vk}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-sage-800 hover:bg-linen-50 transition active:scale-[0.98]"
          >
            <VkIcon className="h-4 w-4 text-[#0077FF]" />
            Написать в VK
          </TrackedAnchor>
        </Container>
      </div>

      <div className="border-t border-linen-200/80 bg-linen-100/80 backdrop-blur-sm">
        <Container className="py-12 md:py-14">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <p className="font-serif text-2xl text-linen-900">{brand.name}</p>
              <p className="mt-2 text-linen-600 text-sm leading-relaxed max-w-xs">
                {brand.tagline}
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-linen-900">Магазин</p>
              <p className="mt-3 text-sm text-linen-600 leading-relaxed">
                {store.name}
                <br />
                {store.address}
                <br />
                <span className="text-linen-500">{store.hours}</span>
              </p>
              <TrackedAnchor
                channel="phone"
                href={links.phone}
                className="mt-2 inline-block text-sm link-underline"
              >
                {links.phoneDisplay}
              </TrackedAnchor>
            </div>
            <div>
              <p className="text-sm font-semibold text-linen-900">Сайт</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/catalog" className="text-linen-600 hover:text-sage-700">
                    Каталог
                  </Link>
                </li>
                <li>
                  <Link href="/store" className="text-linen-600 hover:text-sage-700">
                    Магазин в Костроме
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="text-linen-600 hover:text-sage-700">
                    О бренде
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-linen-900">Онлайн</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <TrackedAnchor
                    channel="vk"
                    href={links.vk}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0077FF] hover:underline font-medium"
                  >
                    ВКонтакте — заказ
                  </TrackedAnchor>
                </li>
                <li>
                  <TrackedAnchor
                    channel="wildberries"
                    href={links.wildberries}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-linen-600 hover:text-purple-700"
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
                    className="text-linen-600 hover:text-blue-600"
                  >
                    Ozon
                  </TrackedAnchor>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-linen-200/80 flex flex-col sm:flex-row sm:justify-between gap-2 text-xs text-linen-500">
            <p>
              © {new Date().getFullYear()} {brand.name}
            </p>
            <p>
              {legal.entity}, {legal.city} · ИНН {legal.inn}
            </p>
          </div>
        </Container>
      </div>
    </footer>
  );
}
