"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { brand } from "@/data/brand";
import { LinenIcon, VkIcon } from "./icons/LinenIcon";
import { TrackedAnchor } from "./TrackedLink";
import { Container } from "./ui/Container";

const nav = [
  { href: "/catalog", label: "Каталог" },
  { href: "/store", label: "Магазин" },
  { href: "/about", label: "О нас" },
  { href: "/reviews", label: "Отзывы" },
  { href: "/delivery-and-payment", label: "Как купить" },
  { href: "/contacts", label: "Контакты" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b border-linen-200/70 bg-white/75 backdrop-blur-md transition-all duration-200 ${
          scrolled ? "shadow-card" : ""
        }`}
      >
        <Container
          className={`flex min-h-[3.25rem] items-center justify-between gap-4 transition-all duration-200 ${
            scrolled ? "py-2" : "py-3.5"
          }`}
        >
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-linen-100 text-linen-500 transition group-hover:bg-sage-100 group-hover:text-sage-600">
              <LinenIcon className="h-5 w-5" />
            </span>
            <span>
              <span
                className={`block font-serif text-linen-900 leading-none transition-all duration-200 ${
                  scrolled ? "text-xl" : "text-xl sm:text-2xl"
                }`}
              >
                {brand.name}
              </span>
              <span className="mt-0.5 block text-[10px] sm:text-xs text-linen-500 tracking-wide">
                лён · хлопок · Кострома
              </span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5">
            {nav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3.5 py-2 text-sm transition-colors ${
                    active
                      ? "text-sage-800 font-medium"
                      : "text-linen-700 hover:text-sage-800"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-3.5 right-3.5 h-0.5 rounded-full bg-sage-600" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <TrackedAnchor
              channel="vk"
              href={brand.links.vk}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#0077FF] px-4 py-2 text-xs font-medium text-white hover:bg-[#0066dd] transition-all duration-200 active:scale-[0.98]"
            >
              <VkIcon className="h-4 w-4" />
              Написать в VK
            </TrackedAnchor>
          </div>

          <button
            type="button"
            className="lg:hidden rounded-full p-2.5 text-linen-800 hover:bg-linen-100 transition"
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </Container>
      </header>

      <div
        className={`fixed inset-0 z-[60] bg-linen-900/20 transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!open}
        onClick={() => setOpen(false)}
      />

      <nav
        className={`fixed top-0 right-0 z-[70] flex h-full w-[min(100%,20rem)] flex-col bg-linen-50/95 backdrop-blur-xl border-l border-linen-200/80 shadow-lift transition-transform duration-300 ease-out lg:hidden ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between border-b border-linen-200/80 px-5 py-4">
          <span className="font-serif text-lg text-linen-900">Меню</span>
          <button
            type="button"
            className="rounded-full p-2 text-linen-700 hover:bg-linen-100"
            aria-label="Закрыть меню"
            onClick={() => setOpen(false)}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-4">
          {nav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-3 text-base transition ${
                  active
                    ? "bg-sage-100 text-sage-800 font-medium"
                    : "text-linen-800 hover:bg-linen-100"
                }`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        <div className="border-t border-linen-200/80 p-4">
          <TrackedAnchor
            channel="vk"
            href={brand.links.vk}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-full bg-[#0077FF] px-4 py-3 text-sm font-medium text-white active:scale-[0.98]"
          >
            <VkIcon className="h-4 w-4" />
            Написать в VK
          </TrackedAnchor>
        </div>
      </nav>
    </>
  );
}
