"use client";

import { brand } from "@/data/brand";
import type { Product } from "@/data/products";
import { TrackedAnchor } from "./TrackedLink";
import { VkContactButton } from "./VkContactButton";

export function ProductCTA({ product }: { product: Product }) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-linen-700">Купить или уточнить:</p>
      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
        {product.wbUrl && (
          <TrackedAnchor
            channel="wildberries"
            trackLabel={product.slug}
            href={product.wbUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex justify-center rounded-full bg-purple-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-purple-800 transition"
          >
            Wildberries
          </TrackedAnchor>
        )}
        {product.ozonUrl && (
          <TrackedAnchor
            channel="ozon"
            trackLabel={product.slug}
            href={product.ozonUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex justify-center rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            Ozon
          </TrackedAnchor>
        )}
        <VkContactButton
          label="Написать в VK"
          trackLabel={product.slug}
          className="!py-2.5 !px-5"
        />
      </div>
      <p className="text-sm text-linen-600">{brand.communication.note}</p>
      {product.inStore && (
        <p className="text-sm text-sage-700">
          Есть в магазине в Костроме — уточните наличие в{" "}
          <TrackedAnchor channel="vk" href={brand.links.vk} className="underline">
            сообщениях VK
          </TrackedAnchor>
          {" "}или по телефону{" "}
          <TrackedAnchor channel="phone" href={brand.links.phone} className="underline">
            {brand.links.phoneDisplay}
          </TrackedAnchor>
        </p>
      )}
      {(product.wbArticle || product.ozonArticle) && (
        <p className="text-xs text-linen-500">
          {product.wbArticle && <>Арт. WB: {product.wbArticle} </>}
          {product.ozonArticle && <>· Ozon: {product.ozonArticle}</>}
        </p>
      )}
    </div>
  );
}
