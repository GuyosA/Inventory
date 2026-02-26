"use server";

import { auth } from "../../../auth";
import { createPost, getUserPosts, getPost } from "@/lib/services/post-service";
import { publishPost } from "@/lib/services/publish-service";
import { createPostSchema } from "@/lib/validators/post";
import { prisma } from "@/lib/prisma";

export async function createPostAction(data: {
  content: string;
  platformConnectionIds: string[];
  scheduledAt?: string | null;
  platformSpecificData?: Record<string, Record<string, unknown>>;
}) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");

  const parsed = createPostSchema.parse(data);
  const post = await createPost(session.user.id, parsed);

  return post;
}

export async function publishNowAction(data: {
  content: string;
  platformConnectionIds: string[];
  platformSpecificData?: Record<string, Record<string, unknown>>;
  mediaIds?: string[];
}) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");

  const parsed = createPostSchema.parse({
    ...data,
    scheduledAt: null,
    mediaIds: data.mediaIds || [],
  });

  const post = await createPost(session.user.id, parsed);

  // Link media to post
  if (data.mediaIds && data.mediaIds.length > 0) {
    await prisma.mediaFile.updateMany({
      where: { id: { in: data.mediaIds } },
      data: { postId: post.id },
    });
  }

  // Immediately publish
  const result = await publishPost(post.id);
  return result;
}

export async function schedulePostAction(data: {
  content: string;
  platformConnectionIds: string[];
  scheduledAt: string;
  platformSpecificData?: Record<string, Record<string, unknown>>;
  mediaIds?: string[];
}) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");

  const parsed = createPostSchema.parse({
    ...data,
    mediaIds: data.mediaIds || [],
  });

  const post = await createPost(session.user.id, parsed);

  // Link media to post
  if (data.mediaIds && data.mediaIds.length > 0) {
    await prisma.mediaFile.updateMany({
      where: { id: { in: data.mediaIds } },
      data: { postId: post.id },
    });
  }

  return post;
}

export async function getPostsAction(status?: string) {
  const session = await auth();
  if (!session?.user?.id) return [];

  return getUserPosts(session.user.id, status);
}

export async function getPostAction(postId: string) {
  const session = await auth();
  if (!session?.user?.id) return null;

  return getPost(postId, session.user.id);
}

export async function deletePostAction(postId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");

  await prisma.post.delete({
    where: { id: postId, userId: session.user.id },
  });

  return { success: true };
}
