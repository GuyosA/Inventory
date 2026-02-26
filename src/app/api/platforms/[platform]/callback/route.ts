import { NextRequest, NextResponse } from "next/server";
import { auth } from "../../../../../../auth";
import { prisma } from "@/lib/prisma";
import { getAdapter } from "@/lib/platforms/registry";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { platform } = await params;
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      new URL(`/platforms?error=${encodeURIComponent(error)}`, request.url)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/platforms?error=No+authorization+code+received", request.url)
    );
  }

  try {
    const adapter = getAdapter(platform);
    const tokens = await adapter.exchangeCode(code);

    // Upsert the connection
    await prisma.platformConnection.upsert({
      where: {
        userId_platform_platformAccountId: {
          userId: session.user.id,
          platform,
          platformAccountId: tokens.platformAccountId,
        },
      },
      update: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        tokenExpiresAt: tokens.expiresAt,
        scopes: tokens.scopes,
        platformUsername: tokens.platformUsername,
        metadata: tokens.metadata ? JSON.stringify(tokens.metadata) : null,
        isActive: true,
      },
      create: {
        userId: session.user.id,
        platform,
        platformAccountId: tokens.platformAccountId,
        platformUsername: tokens.platformUsername,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        tokenExpiresAt: tokens.expiresAt,
        scopes: tokens.scopes,
        metadata: tokens.metadata ? JSON.stringify(tokens.metadata) : null,
      },
    });

    return NextResponse.redirect(
      new URL(`/platforms?connected=${platform}`, request.url)
    );
  } catch (err) {
    console.error(`OAuth callback error for ${platform}:`, err);
    return NextResponse.redirect(
      new URL(`/platforms?error=${encodeURIComponent((err as Error).message)}`, request.url)
    );
  }
}
