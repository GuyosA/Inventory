"use client";

import { Input } from "@/components/ui/input";
import { PLATFORMS, type PlatformId } from "@/lib/constants";

interface PlatformFieldsProps {
  selectedPlatforms: string[];
  platformData: Record<string, Record<string, string>>;
  onChange: (platform: string, field: string, value: string) => void;
}

export function PlatformFields({ selectedPlatforms, platformData, onChange }: PlatformFieldsProps) {
  const needsTitle = selectedPlatforms.some(
    (p) => p === "pinterest" || p === "youtube"
  );
  const needsLink = selectedPlatforms.some(
    (p) => p === "pinterest" || p === "google_business"
  );
  const needsYouTubeTags = selectedPlatforms.includes("youtube");

  if (!needsTitle && !needsLink && !needsYouTubeTags) return null;

  return (
    <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
      <h4 className="text-sm font-medium text-gray-700">Platform-Specific Fields</h4>

      {selectedPlatforms.includes("pinterest") && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PLATFORMS.pinterest.color }} />
            <span className="text-xs font-medium text-gray-600">Pinterest</span>
          </div>
          <Input
            label="Pin Title"
            placeholder="Enter a title for your pin"
            value={platformData.pinterest?.title || ""}
            onChange={(e) => onChange("pinterest", "title", e.target.value)}
          />
          <Input
            label="Destination Link"
            placeholder="https://your-website.com/page"
            value={platformData.pinterest?.link || ""}
            onChange={(e) => onChange("pinterest", "link", e.target.value)}
          />
          <p className="text-xs text-gray-400">
            Title: {(platformData.pinterest?.title || "").length}/100 chars
          </p>
        </div>
      )}

      {selectedPlatforms.includes("youtube") && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PLATFORMS.youtube.color }} />
            <span className="text-xs font-medium text-gray-600">YouTube</span>
          </div>
          <Input
            label="Video Title"
            placeholder="Enter a title for your video"
            value={platformData.youtube?.title || ""}
            onChange={(e) => onChange("youtube", "title", e.target.value)}
          />
          <Input
            label="Tags"
            placeholder="tag1, tag2, tag3"
            value={platformData.youtube?.tags || ""}
            onChange={(e) => onChange("youtube", "tags", e.target.value)}
          />
          <p className="text-xs text-gray-400">
            Title: {(platformData.youtube?.title || "").length}/100 chars
          </p>
        </div>
      )}

      {selectedPlatforms.includes("google_business") && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PLATFORMS.google_business.color }} />
            <span className="text-xs font-medium text-gray-600">Google Business</span>
          </div>
          <Input
            label="Call-to-Action URL"
            placeholder="https://your-website.com"
            value={platformData.google_business?.callToActionUrl || ""}
            onChange={(e) => onChange("google_business", "callToActionUrl", e.target.value)}
          />
          <select
            className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            value={platformData.google_business?.callToActionType || ""}
            onChange={(e) => onChange("google_business", "callToActionType", e.target.value)}
          >
            <option value="">No Call-to-Action</option>
            <option value="LEARN_MORE">Learn More</option>
            <option value="BOOK">Book</option>
            <option value="ORDER">Order Online</option>
            <option value="SHOP">Shop</option>
            <option value="SIGN_UP">Sign Up</option>
            <option value="CALL">Call</option>
          </select>
        </div>
      )}
    </div>
  );
}
