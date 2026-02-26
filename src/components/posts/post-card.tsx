import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { PostStatusBadge } from "./post-status-badge";
import { PLATFORMS, type PlatformId } from "@/lib/constants";
import { timeAgo, formatDateTime } from "@/lib/utils";
import { Calendar } from "lucide-react";

interface PostCardProps {
  post: {
    id: string;
    content: string;
    status: string;
    scheduledAt: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    targets: Array<{
      platform: string;
      status: string;
    }>;
    media: Array<{
      url: string;
      mimeType: string;
    }>;
  };
}

export function PostCard({ post }: PostCardProps) {
  return (
    <Link href={`/posts/${post.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <PostStatusBadge status={post.status} />
                <span className="text-xs text-gray-400">{timeAgo(post.createdAt)}</span>
              </div>

              <p className="text-sm text-gray-700 line-clamp-2">{post.content}</p>

              {post.scheduledAt && post.status === "scheduled" && (
                <p className="mt-2 flex items-center gap-1 text-xs text-blue-600">
                  <Calendar className="h-3 w-3" />
                  Scheduled for {formatDateTime(post.scheduledAt)}
                </p>
              )}

              <div className="mt-3 flex items-center gap-1.5">
                {post.targets.map((target, i) => {
                  const platform = PLATFORMS[target.platform as PlatformId];
                  if (!platform) return null;
                  return (
                    <div
                      key={i}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-white text-[10px] font-bold"
                      style={{
                        backgroundColor: platform.color,
                        opacity: target.status === "failed" ? 0.4 : 1,
                      }}
                      title={`${platform.name}: ${target.status}`}
                    >
                      {platform.name.charAt(0)}
                    </div>
                  );
                })}
              </div>
            </div>

            {post.media.length > 0 && post.media[0].mimeType.startsWith("image") && (
              <div className="h-16 w-16 flex-shrink-0 rounded-lg bg-gray-100 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={post.media[0].url} alt="" className="h-full w-full object-cover" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
