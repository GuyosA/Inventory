import type { PlatformAdapter } from "./types";
import { InstagramAdapter } from "./instagram";
import { FacebookAdapter } from "./facebook";
import { PinterestAdapter } from "./pinterest";
import { GoogleBusinessAdapter } from "./google-business";
import { TikTokAdapter } from "./tiktok";
import { YouTubeAdapter } from "./youtube";

const adapters: Record<string, PlatformAdapter> = {
  instagram: new InstagramAdapter(),
  facebook: new FacebookAdapter(),
  pinterest: new PinterestAdapter(),
  google_business: new GoogleBusinessAdapter(),
  tiktok: new TikTokAdapter(),
  youtube: new YouTubeAdapter(),
};

export function getAdapter(platformId: string): PlatformAdapter {
  const adapter = adapters[platformId];
  if (!adapter) {
    throw new Error(`Unknown platform: ${platformId}`);
  }
  return adapter;
}

export function getAllAdapters(): PlatformAdapter[] {
  return Object.values(adapters);
}
