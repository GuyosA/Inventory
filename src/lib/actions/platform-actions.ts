"use server";

import { auth } from "../../../auth";
import { getAdapter } from "@/lib/platforms/registry";
import { disconnectPlatform, getUserConnections } from "@/lib/services/platform-service";
import { randomBytes } from "crypto";

export async function getConnectUrl(platform: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");

  const adapter = getAdapter(platform);
  const state = randomBytes(32).toString("hex");
  return adapter.getAuthUrl(state);
}

export async function disconnectPlatformAction(connectionId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");

  await disconnectPlatform(connectionId, session.user.id);
  return { success: true };
}

export async function getConnectionsAction() {
  const session = await auth();
  if (!session?.user?.id) return [];

  return getUserConnections(session.user.id);
}
