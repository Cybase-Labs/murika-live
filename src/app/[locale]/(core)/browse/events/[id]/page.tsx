import LiveEventPlayerClient from "./LiveEventPlayerClient";

type Props = {
    params: Promise<{
        locale: string;
        id: string;
    }>;
};

export default async function EventPlayerPage({ params }: Props) {
    const { locale, id } = await params;

    return <LiveEventPlayerClient locale={locale} streamId={id} />;
}