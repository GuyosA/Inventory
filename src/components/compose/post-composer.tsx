"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PlatformSelector } from "./platform-selector";
import { CharCounter } from "./char-counter";
import { MediaUploader, type UploadedMedia } from "./media-uploader";
import { PlatformFields } from "./platform-fields";
import { PlatformPreview } from "./platform-preview";
import { SchedulePicker } from "./schedule-picker";
import { publishNowAction, schedulePostAction } from "@/lib/actions/post-actions";
import { Send, Calendar } from "lucide-react";

interface Connection {
  id: string;
  platform: string;
  platformUsername: string | null;
}

interface PostComposerProps {
  connections: Connection[];
}

export function PostComposer({ connections }: PostComposerProps) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [selectedConnectionIds, setSelectedConnectionIds] = useState<string[]>([]);
  const [media, setMedia] = useState<UploadedMedia[]>([]);
  const [platformData, setPlatformData] = useState<Record<string, Record<string, string>>>({});
  const [scheduledAt, setScheduledAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Get unique platform IDs from selected connections
  const selectedPlatforms = [
    ...new Set(
      selectedConnectionIds
        .map((id) => connections.find((c) => c.id === id)?.platform)
        .filter(Boolean) as string[]
    ),
  ];

  function toggleConnection(connectionId: string) {
    setSelectedConnectionIds((prev) =>
      prev.includes(connectionId)
        ? prev.filter((id) => id !== connectionId)
        : [...prev, connectionId]
    );
  }

  function handlePlatformDataChange(platform: string, field: string, value: string) {
    setPlatformData((prev) => ({
      ...prev,
      [platform]: { ...prev[platform], [field]: value },
    }));
  }

  function handleUpload(file: UploadedMedia) {
    setMedia((prev) => [...prev, file]);
  }

  function handleRemoveMedia(id: string) {
    setMedia((prev) => prev.filter((m) => m.id !== id));
  }

  async function handlePublishNow() {
    if (!content.trim() || selectedConnectionIds.length === 0) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await publishNowAction({
        content,
        platformConnectionIds: selectedConnectionIds,
        platformSpecificData: platformData,
        mediaIds: media.map((m) => m.id),
      });

      setSuccess(
        result.status === "published"
          ? "Published to all platforms!"
          : result.status === "partially_failed"
          ? "Published to some platforms. Check post details for errors."
          : "Publishing failed. Check post details for errors."
      );

      setTimeout(() => router.push("/posts"), 2000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSchedule() {
    if (!content.trim() || selectedConnectionIds.length === 0 || !scheduledAt) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await schedulePostAction({
        content,
        platformConnectionIds: selectedConnectionIds,
        scheduledAt: new Date(scheduledAt).toISOString(),
        platformSpecificData: platformData,
        mediaIds: media.map((m) => m.id),
      });

      setSuccess("Post scheduled!");
      setTimeout(() => router.push("/schedule"), 2000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
      {/* Left: Composer form */}
      <div className="lg:col-span-3 space-y-6">
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}
        {success && (
          <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</div>
        )}

        <PlatformSelector
          connections={connections}
          selected={selectedConnectionIds}
          onToggle={toggleConnection}
        />

        <div className="space-y-2">
          <Textarea
            label="Content"
            placeholder="Write your post content here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
          />
          <CharCounter content={content} selectedPlatforms={selectedPlatforms} />
        </div>

        <MediaUploader media={media} onUpload={handleUpload} onRemove={handleRemoveMedia} />

        <PlatformFields
          selectedPlatforms={selectedPlatforms}
          platformData={platformData}
          onChange={handlePlatformDataChange}
        />

        <SchedulePicker scheduledAt={scheduledAt} onChange={setScheduledAt} />

        <div className="flex items-center gap-3 border-t border-gray-200 pt-6">
          {scheduledAt ? (
            <Button
              size="lg"
              onClick={handleSchedule}
              loading={loading}
              disabled={!content.trim() || selectedConnectionIds.length === 0}
            >
              <Calendar className="h-4 w-4" />
              Schedule Post
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={handlePublishNow}
              loading={loading}
              disabled={!content.trim() || selectedConnectionIds.length === 0}
            >
              <Send className="h-4 w-4" />
              Publish Now
            </Button>
          )}
          <span className="text-sm text-gray-500">
            to {selectedConnectionIds.length} platform{selectedConnectionIds.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Right: Live previews */}
      <div className="lg:col-span-2">
        <div className="sticky top-24">
          <PlatformPreview
            content={content}
            selectedPlatforms={selectedPlatforms}
            media={media}
            platformData={platformData}
          />
        </div>
      </div>
    </div>
  );
}
