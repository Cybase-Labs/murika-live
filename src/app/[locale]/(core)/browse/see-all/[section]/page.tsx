import BrowseSeeAllPageClient from "./BrowseSeeAllPageClient";


type Props = {
    params: Promise<{
        locale: string;
        section: string;
    }>;
};

export default async function BrowseSeeAllPage({ params }: Props) {
    const { locale, section } = await params;

    return <BrowseSeeAllPageClient locale={locale} section={section} />;
}