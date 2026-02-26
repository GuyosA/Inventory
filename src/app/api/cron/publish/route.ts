import { NextRequest, NextResponse } from "next/server";
import { processScheduledPosts } from "@/lib/services/schedule-service";

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const results = await processScheduledPosts();
    return NextResponse.json({
      processed: results.length,
      results,
    });
  } catch (error) {
    console.error("[Cron] Error processing scheduled posts:", error);
    return NextResponse.json(
      { error: "Failed to process scheduled posts" },
      { status: 500 }
    );
  }
}
