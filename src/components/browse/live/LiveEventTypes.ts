import type { LiveStream } from "@/services/live-events";

export type LiveRailItem = LiveStream;

export type HoverPosition = {
    top: number;
    left: number;
    width: number;
};

export type SaveToggleHandler = (streamId: string) => void;