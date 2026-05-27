"use client";

import { brand } from "@/data/brand";
import { VkContactButton } from "./VkContactButton";

export function ContactForm() {
  return (
    <div className="rounded-2xl border border-linen-200 bg-linen-50 p-6 max-w-lg">
      <h3 className="font-semibold text-linen-900">Заказ и вопросы</h3>
      <p className="mt-2 text-linen-600 text-sm leading-relaxed">
        {brand.communication.note}
      </p>
      <div className="mt-6">
        <VkContactButton trackLabel="contacts_page" />
      </div>
      <p className="mt-4 text-xs text-linen-500">
        Откроется сообщество{" "}
        <a
          href={brand.links.vk}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sage-700 underline"
        >
          vk.com/linen44
        </a>
        — нажмите «Написать сообществу».
      </p>
    </div>
  );
}
