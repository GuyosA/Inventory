import { prisma } from "@/lib/prisma";
import { getAdapter } from "@/lib/platforms/registry";

export async function getUserConnections(userId: string) {
  return prisma.platformConnection.findMany({
    where: { userId, isActive: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getConnection(id: string, userId: string) {
  return prisma.platformConnection.findFirst({
    where: { id, userId },
  });
}

export async function disconnectPlatform(connectionId: string, userId: string) {
  return prisma.platformConnection.update({
    where: { id: connectionId, userId },
    data: { isActive: false },
  });
}

export async function getValidAccessToken(connectionId: string): Promise<string> {
  const connection = await prisma.platformConnection.findUniqueOrThrow({
    where: { id: connectionId },
  });

  // Check if token is expired or about to expire (within 5 minutes)
  if (connection.tokenExpiresAt && connection.tokenExpiresAt < new Date(Date.now() + 5 * 60 * 1000)) {
    if (!connection.refreshToken) {
      throw new Error(`Token expired for ${connection.platform} and no refresh token available`);
    }

    const adapter = getAdapter(connection.platform);
    const tokens = await adapter.refreshAccessToken(connection.refreshToken);

    await prisma.platformConnection.update({
      where: { id: connectionId },
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken || connection.refreshToken,
        tokenExpiresAt: tokens.expiresAt,
      },
    });

    return tokens.accessToken;
  }

  return connection.accessToken;
}
