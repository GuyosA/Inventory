"use client";

import { cn } from "@/lib/utils";
import { PLATFORMS, type PlatformId } from "@/lib/constants";

interface CharCounterProps {
  content: string;
  selectedPlatforms: string[]; // platform IDs (not connection IDs)
}

export function CharCounter({ content, selectedPlatforms }: CharCounterProps) {
  if (selectedPlatforms.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-3">
      {selectedPlatforms.map((platformId) => {
        const platform = PLATFORMS[platformId as PlatformId];
        if (!platform) return null;

        const current = content.length;
        const max = platform.maxCaptionLength;
        const percentage = (current / max) * 100;
        const isOver = current > max;
        const isWarning = percentage > 80 && !isOver;

        return (
          <div key={platformId} className="flex items-center gap-2">
            <div
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: platform.color }}
            />
            <span
              className={cn(
                "text-xs font-medium",
                isOver ? "text-red-600" : isWarning ? "text-yellow-600" : "text-gray-500"
              )}
            >
              {current.toLocaleString()}/{max.toLocaleString()}
            </span>
          </div>
        );
      })}
    </div>
  );
}
