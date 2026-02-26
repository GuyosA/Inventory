/**
 * Standalone scheduler process.
 * Run with: npm run scheduler
 *
 * Polls /api/cron/publish every minute to process scheduled posts.
 * In production, you'd use a proper cron service (Vercel Cron, AWS EventBridge, etc.)
 */

const CRON_SECRET = process.env.CRON_SECRET || "dev-cron-secret";
const BASE_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";
const POLL_INTERVAL = 60 * 1000; // 1 minute

async function poll() {
  try {
    const res = await fetch(`${BASE_URL}/api/cron/publish`, {
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    const data = await res.json();

    if (data.processed > 0) {
      console.log(`[Scheduler] Processed ${data.processed} posts:`, data.results);
    }
  } catch (error) {
    console.error("[Scheduler] Error:", error);
  }
}

console.log("[Scheduler] Starting... Polling every 60 seconds.");
console.log(`[Scheduler] Target: ${BASE_URL}/api/cron/publish`);

// Initial poll
poll();

// Set up recurring poll
setInterval(poll, POLL_INTERVAL);
