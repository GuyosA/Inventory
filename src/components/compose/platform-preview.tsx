"use client";

import { PLATFORMS, type PlatformId } from "@/lib/constants";
import type { UploadedMedia } from "./media-uploader";

interface PlatformPreviewProps {
  content: string;
  selectedPlatforms: string[];
  media: UploadedMedia[];
  platformData: Record<string, Record<string, string>>;
}

export function PlatformPreview({
  content,
  selectedPlatforms,
  media,
  platformData,
}: PlatformPreviewProps) {
  if (selectedPlatforms.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-gray-700">Preview</h3>
      <div className="space-y-3">
        {selectedPlatforms.map((platformId) => {
          const platform = PLATFORMS[platformId as PlatformId];
          if (!platform) return null;
          const data = platformData[platformId] || {};

          return (
            <div key={platformId} className="rounded-lg border border-gray-200 bg-white overflow-hidden">
              {/* Platform header */}
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-gray-100">
                <div
                  className="h-6 w-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{ backgroundColor: platform.color }}
                >
                  {platform.name.charAt(0)}
                </div>
                <span className="text-sm font-medium text-gray-900">{platform.name}</span>
              </div>

              {/* Content preview */}
              <div className="p-4 space-y-3">
                {/* Title (YouTube, Pinterest) */}
                {(platformId === "youtube" || platformId === "pinterest") && data.title && (
                  <p className="font-semibold text-gray-900 text-sm">{data.title}</p>
                )}

                {/* Media preview */}
                {media.length > 0 && platform.supportsImages && (
                  <div className="flex gap-2 overflow-x-auto">
                    {media.slice(0, platform.maxImages || 1).map((m) => (
                      <div key={m.id} className="h-32 w-32 flex-shrink-0 rounded-lg bg-gray-100 overflow-hidden">
                        {m.mimeType.startsWith("image") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                            Video
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Text content */}
                <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                  {content.length > platform.maxCaptionLength
                    ? content.slice(0, platform.maxCaptionLength) + "..."
                    : content || (
                        <span className="text-gray-400 italic">Your post content will appear here...</span>
                      )}
                </p>

                {/* Link (Pinterest, Google Business) */}
                {(data.link || data.callToActionUrl) && (
                  <p className="text-xs text-blue-600 truncate">
                    {data.link || data.callToActionUrl}
                  </p>
                )}

                {/* Tags (YouTube) */}
                {data.tags && (
                  <div className="flex flex-wrap gap-1">
                    {data.tags.split(",").map((tag: string, i: number) => (
                      <span key={i} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                        {tag.trim()}
                      </span>
                    ))}
                  </div>
                )}

                {/* Char count indicator */}
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>
                    {content.length > platform.maxCaptionLength ? (
                      <span className="text-red-500 font-medium">
                        Over limit by {(content.length - platform.maxCaptionLength).toLocaleString()} chars
                      </span>
                    ) : (
                      `${(platform.maxCaptionLength - content.length).toLocaleString()} chars remaining`
                    )}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
