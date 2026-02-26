import { auth } from "../../../../../auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PostStatusBadge } from "@/components/posts/post-status-badge";
import { PLATFORMS, type PlatformId } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { ArrowLeft, Check, X as XIcon } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Post Details - PostFlow" };

export default async function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;

  const post = await prisma.post.findFirst({
    where: { id, userId: session.user.id },
    include: {
      targets: { include: { connection: true } },
      media: true,
    },
  });

  if (!post) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/posts" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4" />
        Back to Posts
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Post Details</CardTitle>
            <PostStatusBadge status={post.status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Content</label>
            <p className="mt-1 text-gray-900 whitespace-pre-wrap">{post.content}</p>
          </div>

          {post.scheduledAt && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Scheduled For</label>
              <p className="mt-1 text-gray-900">{formatDateTime(post.scheduledAt)}</p>
            </div>
          )}

          {post.publishedAt && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Published At</label>
              <p className="mt-1 text-gray-900">{formatDateTime(post.publishedAt)}</p>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Created</label>
            <p className="mt-1 text-gray-900">{formatDateTime(post.createdAt)}</p>
          </div>

          {/* Media */}
          {post.media.length > 0 && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Media</label>
              <div className="mt-2 flex flex-wrap gap-3">
                {post.media.map((m) => (
                  <div key={m.id} className="h-24 w-24 rounded-lg bg-gray-100 overflow-hidden">
                    {m.mimeType.startsWith("image") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.url} alt={m.originalName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                        Video
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Platform results */}
      <Card>
        <CardHeader>
          <CardTitle>Platform Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-gray-100">
            {post.targets.map((target) => {
              const platform = PLATFORMS[target.platform as PlatformId];
              return (
                <div key={target.id} className="flex items-center gap-4 py-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-white font-bold"
                    style={{ backgroundColor: platform?.color || "#888" }}
                  >
                    {platform?.name.charAt(0) || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{platform?.name || target.platform}</p>
                    {target.connection?.platformUsername && (
                      <p className="text-sm text-gray-500">@{target.connection.platformUsername}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {target.status === "published" && (
                      <span className="flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                        <Check className="h-3 w-3" /> Published
                      </span>
                    )}
                    {target.status === "failed" && (
                      <div className="text-right">
                        <span className="flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
                          <XIcon className="h-3 w-3" /> Failed
                        </span>
                        {target.errorMessage && (
                          <p className="mt-1 text-xs text-red-600 max-w-xs truncate">
                            {target.errorMessage}
                          </p>
                        )}
                      </div>
                    )}
                    {target.status === "pending" && (
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                        Pending
                      </span>
                    )}
                    {target.status === "publishing" && (
                      <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-700">
                        Publishing...
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
