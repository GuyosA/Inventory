import { prisma } from "@/lib/prisma";
import { publishPost } from "@/lib/services/publish-service";
import { getScheduledDuePosts } from "@/lib/services/post-service";

export async function processScheduledPosts() {
  const duePosts = await getScheduledDuePosts();

  console.log(`[Scheduler] Found ${duePosts.length} due posts`);

  const results = [];

  for (const post of duePosts) {
    try {
      console.log(`[Scheduler] Publishing post ${post.id}`);
      const result = await publishPost(post.id);
      results.push({ postId: post.id, status: result.status });
    } catch (error) {
      console.error(`[Scheduler] Failed to publish post ${post.id}:`, error);

      await prisma.post.update({
        where: { id: post.id },
        data: { status: "failed" },
      });

      results.push({ postId: post.id, status: "failed", error: (error as Error).message });
    }
  }

  return results;
}

export async function cancelScheduledPost(postId: string, userId: string) {
  const post = await prisma.post.findFirst({
    where: { id: postId, userId, status: "scheduled" },
  });

  if (!post) {
    throw new Error("Scheduled post not found");
  }

  await prisma.post.update({
    where: { id: postId },
    data: { status: "draft", scheduledAt: null },
  });

  return { success: true };
}
