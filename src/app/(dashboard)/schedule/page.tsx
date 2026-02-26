import { auth } from "../../../../auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PostCard } from "@/components/posts/post-card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Calendar, PenSquare } from "lucide-react";

export const metadata = { title: "Schedule - PostFlow" };

export default async function SchedulePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const scheduledPosts = await prisma.post.findMany({
    where: { userId: session.user.id, status: "scheduled" },
    include: {
      targets: true,
      media: true,
    },
    orderBy: { scheduledAt: "asc" },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Scheduled Posts</h2>
          <p className="mt-1 text-gray-600">
            {scheduledPosts.length} post{scheduledPosts.length !== 1 ? "s" : ""} scheduled
          </p>
        </div>
        <Link href="/compose">
          <Button>
            <PenSquare className="h-4 w-4" />
            Schedule New
          </Button>
        </Link>
      </div>

      {scheduledPosts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center">
          <Calendar className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No scheduled posts</h3>
          <p className="mt-1 text-sm text-gray-500">
            Schedule a post from the composer to see it here.
          </p>
          <Link href="/compose">
            <Button className="mt-4">Create & Schedule</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {scheduledPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
