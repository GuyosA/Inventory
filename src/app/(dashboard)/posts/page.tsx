import { auth } from "../../../../auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PostCard } from "@/components/posts/post-card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PenSquare } from "lucide-react";

export const metadata = { title: "Posts - PostFlow" };

export default async function PostsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const posts = await prisma.post.findMany({
    where: { userId: session.user.id },
    include: {
      targets: true,
      media: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Posts</h2>
          <p className="mt-1 text-gray-600">All your published and scheduled posts.</p>
        </div>
        <Link href="/compose">
          <Button>
            <PenSquare className="h-4 w-4" />
            New Post
          </Button>
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center">
          <PenSquare className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No posts yet</h3>
          <p className="mt-1 text-sm text-gray-500">Create your first post to get started.</p>
          <Link href="/compose">
            <Button className="mt-4">Create Post</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
