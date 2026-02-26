"use client";

import { cn } from "@/lib/utils";
import { PLATFORMS, type PlatformId } from "@/lib/constants";
import { Check } from "lucide-react";

interface PlatformSelectorProps {
  connections: Array<{
    id: string;
    platform: string;
    platformUsername: string | null;
  }>;
  selected: string[];
  onToggle: (connectionId: string) => void;
}

export function PlatformSelector({ connections, selected, onToggle }: PlatformSelectorProps) {
  if (connections.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center">
        <p className="text-sm text-gray-500">
          No platforms connected.{" "}
          <a href="/platforms" className="font-medium text-brand-600 hover:text-brand-500">
            Connect your accounts
          </a>{" "}
          to start publishing.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">Publish to</label>
      <div className="flex flex-wrap gap-2">
        {connections.map((conn) => {
          const platform = PLATFORMS[conn.platform as PlatformId];
          if (!platform) return null;
          const isSelected = selected.includes(conn.id);

          return (
            <button
              key={conn.id}
              type="button"
              onClick={() => onToggle(conn.id)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-all",
                isSelected
                  ? "border-transparent text-white shadow-sm"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              )}
              style={isSelected ? { backgroundColor: platform.color } : undefined}
            >
              {isSelected && <Check className="h-3.5 w-3.5" />}
              {platform.name}
              {conn.platformUsername && (
                <span className={cn("text-xs", isSelected ? "opacity-80" : "text-gray-400")}>
                  @{conn.platformUsername}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
