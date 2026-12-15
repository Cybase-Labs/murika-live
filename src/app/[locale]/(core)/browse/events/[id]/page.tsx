import type { Metadata } from "next";
import LiveEventPlayerClient from "./LiveEventPlayerClient";
import { getEventById } from "@/lib/server-api";
import { buildEventMetadata, unwrapApiData } from "@/lib/event-seo";

type Props = {
    params: Promise<{
        locale: string;
        id: string;
    }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale, id } = await params;
    const response = await getEventById(id);
    const event = unwrapApiData(response);

    return buildEventMetadata({
        event,
        locale,
        path: `/events/${encodeURIComponent(id)}`,
    });
}

export default async function EventPlayerPage({ params }: Props) {
    const { locale, id } = await params;

    return <LiveEventPlayerClient locale={locale} streamId={id} />;
}
