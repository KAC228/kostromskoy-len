import React from 'react';
import { notFound } from 'next/navigation';
import { BASE_CATALOG, getProductById } from '@/lib/catalog';
import { ProductDetailClient } from '@/components/ProductDetailClient';

export function generateStaticParams() {
  return BASE_CATALOG.map((p) => ({ id: p.id }));
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = getProductById(id);
  if (!product) notFound();

  return <ProductDetailClient baseProduct={product} />;
}
