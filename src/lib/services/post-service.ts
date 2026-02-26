import { prisma } from "@/lib/prisma";
import type { CreatePostInput } from "@/lib/validators/post";

export async function createPost(userId: string, input: CreatePostInput) {
  const connections = await prisma.platformConnection.findMany({
    where: {
      id: { in: input.platformConnectionIds },
      userId,
      isActive: true,
    },
  });

  if (connections.length === 0) {
    throw new Error("No valid platform connections selected");
  }

  const status = input.scheduledAt ? "scheduled" : "draft";

  const post = await prisma.post.create({
    data: {
      userId,
      content: input.content,
      status,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      targets: {
        create: connections.map((conn) => ({
          platformConnectionId: conn.id,
          platform: conn.platform,
          platformSpecificData: input.platformSpecificData[conn.platform]
            ? JSON.stringify(input.platformSpecificData[conn.platform])
            : null,
        })),
      },
    },
    include: {
      targets: { include: { connection: true } },
      media: true,
    },
  });

  return post;
}

export async function getUserPosts(userId: string, status?: string) {
  return prisma.post.findMany({
    where: {
      userId,
      ...(status ? { status } : {}),
    },
    include: {
      targets: { include: { connection: true } },
      media: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPost(postId: string, userId: string) {
  return prisma.post.findFirst({
    where: { id: postId, userId },
    include: {
      targets: { include: { connection: true } },
      media: true,
    },
  });
}

export async function getScheduledDuePosts() {
  return prisma.post.findMany({
    where: {
      status: "scheduled",
      scheduledAt: { lte: new Date() },
    },
    include: {
      targets: { include: { connection: true } },
      media: true,
    },
  });
}
