"use server";

import { auth } from "../../../auth";
import { cancelScheduledPost } from "@/lib/services/schedule-service";

export async function cancelScheduleAction(postId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");

  return cancelScheduledPost(postId, session.user.id);
}
