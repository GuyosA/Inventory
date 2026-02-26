"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PLATFORMS, type PlatformId } from "@/lib/constants";
import { getConnectUrl, disconnectPlatformAction } from "@/lib/actions/platform-actions";
import { useRouter } from "next/navigation";
import { Check, Unplug } from "lucide-react";

interface PlatformCardProps {
  platformId: PlatformId;
  connection?: {
    id: string;
    platformUsername: string | null;
    isActive: boolean;
  } | null;
}

export function PlatformCard({ platformId, connection }: PlatformCardProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const platform = PLATFORMS[platformId];
  const isConnected = !!connection?.isActive;

  async function handleConnect() {
    setLoading(true);
    try {
      const url = await getConnectUrl(platformId);
      window.location.href = url;
    } catch {
      setLoading(false);
    }
  }

  async function handleDisconnect() {
    if (!connection) return;
    setLoading(true);
    try {
      await disconnectPlatformAction(connection.id);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="flex items-center gap-4 p-5">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl text-white text-lg font-bold"
            style={{ backgroundColor: platform.color }}
          >
            {platform.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900">{platform.name}</h3>
            {isConnected ? (
              <p className="text-sm text-green-600 flex items-center gap-1">
                <Check className="h-3.5 w-3.5" />
                Connected{connection.platformUsername ? ` as @${connection.platformUsername}` : ""}
              </p>
            ) : (
              <p className="text-sm text-gray-500">Not connected</p>
            )}
          </div>
          {isConnected ? (
            <Button variant="outline" size="sm" onClick={handleDisconnect} loading={loading}>
              <Unplug className="h-4 w-4" />
              Disconnect
            </Button>
          ) : (
            <Button size="sm" onClick={handleConnect} loading={loading}>
              Connect
            </Button>
          )}
        </div>
        <div className="border-t border-gray-100 bg-gray-50 px-5 py-3">
          <div className="flex flex-wrap gap-2">
            {platform.supportsImages && (
              <span className="rounded-md bg-white px-2 py-0.5 text-xs text-gray-600 border border-gray-200">Images</span>
            )}
            {platform.supportsVideo && (
              <span className="rounded-md bg-white px-2 py-0.5 text-xs text-gray-600 border border-gray-200">Video</span>
            )}
            {platform.supportsLinks && (
              <span className="rounded-md bg-white px-2 py-0.5 text-xs text-gray-600 border border-gray-200">Links</span>
            )}
            <span className="rounded-md bg-white px-2 py-0.5 text-xs text-gray-600 border border-gray-200">
              {platform.maxCaptionLength.toLocaleString()} chars
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
