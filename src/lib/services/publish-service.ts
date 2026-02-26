import { prisma } from "@/lib/prisma";
import { getAdapter } from "@/lib/platforms/registry";
import { getValidAccessToken } from "@/lib/services/platform-service";
import type { PublishPayload } from "@/lib/platforms/types";

export async function publishPost(postId: string) {
  const post = await prisma.post.findUniqueOrThrow({
    where: { id: postId },
    include: {
      targets: { include: { connection: true } },
      media: true,
    },
  });

  // Mark post as publishing
  await prisma.post.update({
    where: { id: postId },
    data: { status: "publishing" },
  });

  const results: Array<{ targetId: string; success: boolean; error?: string }> = [];

  // Fan out to all platform targets concurrently
  await Promise.allSettled(
    post.targets.map(async (target) => {
      try {
        // Mark target as publishing
        await prisma.postPlatformTarget.update({
          where: { id: target.id },
          data: { status: "publishing" },
        });

        const adapter = getAdapter(target.platform);
        const accessToken = await getValidAccessToken(target.platformConnectionId);

        const mediaUrls = post.media.map((m) => {
          // Convert relative paths to absolute URLs
          if (m.url.startsWith("/")) {
            return `${process.env.NEXTAUTH_URL}${m.url}`;
          }
          return m.url;
        });

        const payload: PublishPayload = {
          content: post.content,
          mediaUrls,
          mediaTypes: post.media.map((m) => m.mimeType),
          platformSpecificData: target.platformSpecificData
            ? JSON.parse(target.platformSpecificData)
            : undefined,
        };

        // Validate before publishing
        const errors = adapter.validate(payload);
        if (errors.length > 0) {
          const errorMsg = errors.map((e) => e.message).join("; ");
          await prisma.postPlatformTarget.update({
            where: { id: target.id },
            data: { status: "failed", errorMessage: errorMsg },
          });
          results.push({ targetId: target.id, success: false, error: errorMsg });
          return;
        }

        const result = await adapter.publish(accessToken, payload);

        await prisma.postPlatformTarget.update({
          where: { id: target.id },
          data: {
            status: result.success ? "published" : "failed",
            platformPostId: result.platformPostId,
            errorMessage: result.error,
            publishedAt: result.success ? new Date() : null,
          },
        });

        results.push({
          targetId: target.id,
          success: result.success,
          error: result.error,
        });
      } catch (error) {
        await prisma.postPlatformTarget.update({
          where: { id: target.id },
          data: {
            status: "failed",
            errorMessage: (error as Error).message,
          },
        });
        results.push({
          targetId: target.id,
          success: false,
          error: (error as Error).message,
        });
      }
    })
  );

  // Determine overall post status
  const allSucceeded = results.every((r) => r.success);
  const allFailed = results.every((r) => !r.success);

  let finalStatus: string;
  if (allSucceeded) {
    finalStatus = "published";
  } else if (allFailed) {
    finalStatus = "failed";
  } else {
    finalStatus = "partially_failed";
  }

  await prisma.post.update({
    where: { id: postId },
    data: {
      status: finalStatus,
      publishedAt: allSucceeded || !allFailed ? new Date() : null,
    },
  });

  return { postId, status: finalStatus, results };
}
