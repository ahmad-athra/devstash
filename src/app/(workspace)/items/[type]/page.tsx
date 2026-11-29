import React from 'react';
import { notFound } from 'next/navigation';
import ItemTypeClient from './ItemTypeClient';
import { getItemTypes } from '@/lib/db/itemType';

interface PageProps {
  params: Promise<{ type: string }>;
}

export default async function ItemTypePage({ params }: PageProps) {
  const { type } = await params;
  const slug = type.toLowerCase();
  const itemTypes = await getItemTypes();

  const isKnownType = itemTypes.some(
    (itemType) => slug === itemType.name || slug === `${itemType.name}s`
  );

  if (!isKnownType) {
    notFound();
  }

  return <ItemTypeClient typeParam={type} />;
}
