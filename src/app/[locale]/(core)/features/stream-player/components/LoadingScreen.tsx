"use client";

export default function LoadingScreen() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-[#05050b] text-white">
            <div className="h-14 w-14 animate-spin rounded-full border-4 border-[#f71849]/20 border-t-[#f71849]" />
        </main>
    );
}