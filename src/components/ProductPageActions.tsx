"use client";

import type { Product } from "@/data/products";
import { ProductCTA } from "./ProductCTA";
import { VkContactButton } from "./VkContactButton";

export function ProductPageActions({ product }: { product: Product }) {
  return (
    <>
      <div className="hidden lg:block">
        <ProductCTA product={product} />
      </div>

      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-linen-200 bg-white/95 backdrop-blur-sm p-4 shadow-lift">
        <div className="mx-auto flex max-w-6xl gap-2">
          {product.wbUrl && (
            <a
              href={product.wbUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex justify-center rounded-full bg-purple-700 px-4 py-2.5 text-sm font-medium text-white active:scale-[0.98]"
            >
              WB
            </a>
          )}
          {product.ozonUrl && (
            <a
              href={product.ozonUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex justify-center rounded-full bg-blue-600 px-4 py-2.5 text-sm font-medium text-white active:scale-[0.98]"
            >
              Ozon
            </a>
          )}
          <VkContactButton
            label="VK"
            trackLabel={product.slug}
            className="flex-1 justify-center !py-2.5 !px-4 !rounded-full"
          />
        </div>
      </div>
      <div className="lg:hidden h-20" aria-hidden />
    </>
  );
}
