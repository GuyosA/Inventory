import { auth } from "../../../../auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Settings - PostFlow" };

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: { name: true, email: true, createdAt: true },
  });

  const connectionCount = await prisma.platformConnection.count({
    where: { userId: session.user.id, isActive: true },
  });

  const postCount = await prisma.post.count({
    where: { userId: session.user.id },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
        <p className="mt-1 text-gray-600">Manage your account settings.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Name</label>
            <p className="mt-1 text-gray-900">{user.name || "Not set"}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Email</label>
            <p className="mt-1 text-gray-900">{user.email}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Member Since</label>
            <p className="mt-1 text-gray-900">
              {new Date(user.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Usage</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Connected Platforms</span>
            <span className="font-medium text-gray-900">{connectionCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Total Posts</span>
            <span className="font-medium text-gray-900">{postCount}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>API Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
            To connect social media platforms, you need to configure API credentials for each
            platform in your <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">.env</code> file.
            See <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">.env.example</code> for
            required environment variables.
          </p>
          <div className="mt-4 rounded-lg bg-gray-50 p-4 text-sm">
            <p className="font-medium text-gray-700 mb-2">Required API Keys:</p>
            <ul className="space-y-1 text-gray-600">
              <li>Meta (Facebook + Instagram): <code className="text-xs bg-gray-100 rounded px-1">META_APP_ID</code>, <code className="text-xs bg-gray-100 rounded px-1">META_APP_SECRET</code></li>
              <li>Pinterest: <code className="text-xs bg-gray-100 rounded px-1">PINTEREST_APP_ID</code>, <code className="text-xs bg-gray-100 rounded px-1">PINTEREST_APP_SECRET</code></li>
              <li>Google (YouTube + GBP): <code className="text-xs bg-gray-100 rounded px-1">GOOGLE_CLIENT_ID</code>, <code className="text-xs bg-gray-100 rounded px-1">GOOGLE_CLIENT_SECRET</code></li>
              <li>TikTok: <code className="text-xs bg-gray-100 rounded px-1">TIKTOK_CLIENT_KEY</code>, <code className="text-xs bg-gray-100 rounded px-1">TIKTOK_CLIENT_SECRET</code></li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
