import { auth } from "../../../../auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PostCard } from "@/components/posts/post-card";
import { PLATFORMS, type PlatformId } from "@/lib/constants";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PenSquare, Link2, FileText, Calendar, Check, AlertCircle } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Dashboard - PostFlow" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [connections, postCounts, recentPosts, upcomingScheduled] = await Promise.all([
    prisma.platformConnection.findMany({
      where: { userId: session.user.id, isActive: true },
    }),
    prisma.post.groupBy({
      by: ["status"],
      where: { userId: session.user.id },
      _count: true,
    }),
    prisma.post.findMany({
      where: { userId: session.user.id },
      include: { targets: true, media: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.post.findMany({
      where: { userId: session.user.id, status: "scheduled" },
      include: { targets: true, media: true },
      orderBy: { scheduledAt: "asc" },
      take: 3,
    }),
  ]);

  const totalPosts = postCounts.reduce((sum, g) => sum + g._count, 0);
  const publishedCount = postCounts.find((g) => g.status === "published")?._count || 0;
  const scheduledCount = postCounts.find((g) => g.status === "scheduled")?._count || 0;
  const failedCount =
    (postCounts.find((g) => g.status === "failed")?._count || 0) +
    (postCounts.find((g) => g.status === "partially_failed")?._count || 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Welcome{session.user.name ? `, ${session.user.name}` : ""}
          </h2>
          <p className="mt-1 text-gray-600">Here&apos;s an overview of your social media publishing.</p>
        </div>
        <Link href="/compose">
          <Button>
            <PenSquare className="h-4 w-4" />
            New Post
          </Button>
        </Link>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                <Link2 className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{connections.length}</p>
                <p className="text-sm text-gray-500">Connected</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100">
                <Check className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{publishedCount}</p>
                <p className="text-sm text-gray-500">Published</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{scheduledCount}</p>
                <p className="text-sm text-gray-500">Scheduled</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{failedCount}</p>
                <p className="text-sm text-gray-500">Failed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        {/* Connected platforms */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Platforms</CardTitle>
                <Link href="/platforms" className="text-sm text-brand-600 hover:text-brand-500">
                  Manage
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {connections.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-sm text-gray-500">No platforms connected yet.</p>
                  <Link href="/platforms">
                    <Button variant="outline" size="sm" className="mt-2">Connect</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {connections.map((conn) => {
                    const platform = PLATFORMS[conn.platform as PlatformId];
                    if (!platform) return null;
                    return (
                      <div key={conn.id} className="flex items-center gap-3">
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-white text-xs font-bold"
                          style={{ backgroundColor: platform.color }}
                        >
                          {platform.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{platform.name}</p>
                          {conn.platformUsername && (
                            <p className="text-xs text-gray-500">@{conn.platformUsername}</p>
                          )}
                        </div>
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-100">
                          <Check className="h-3 w-3 text-green-600" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming scheduled */}
          {upcomingScheduled.length > 0 && (
            <Card className="mt-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Upcoming</CardTitle>
                  <Link href="/schedule" className="text-sm text-brand-600 hover:text-brand-500">
                    View all
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {upcomingScheduled.map((post) => (
                    <Link key={post.id} href={`/posts/${post.id}`} className="block">
                      <div className="rounded-lg border border-gray-100 p-3 hover:bg-gray-50 transition-colors">
                        <p className="text-sm text-gray-700 line-clamp-1">{post.content}</p>
                        {post.scheduledAt && (
                          <p className="mt-1 text-xs text-blue-600">
                            {formatDateTime(post.scheduledAt)}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Recent posts */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Posts</h3>
            <Link href="/posts" className="text-sm text-brand-600 hover:text-brand-500">
              View all
            </Link>
          </div>
          {recentPosts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center">
              <p className="text-sm text-gray-500">No posts yet. Create your first post!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
