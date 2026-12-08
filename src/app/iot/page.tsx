import React from "react";
import type {Metadata} from "next";

export const metadata: Metadata = {alternates: {canonical: "/iot"}};

export default function VoiceActing() {
    return (
        <div>
            <h2 className="text-3xl font-bold text-center mb-12">Minecraft Escape Map</h2>
            <h5 className="text-center">The map is currently in development and not ready to play or test</h5>
        </div>
    );
}