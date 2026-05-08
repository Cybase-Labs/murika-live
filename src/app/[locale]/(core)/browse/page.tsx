// src/app/[locale]/(core)/browse/page.tsx

import BrowsePageClient from "./BrowsePageClient";



type Props = {
  params: Promise<{ locale: string }>;
};

export default async function BrowsePage({ params }: Props) {
  const { locale } = await params;
  return <BrowsePageClient locale={locale} />;
}
