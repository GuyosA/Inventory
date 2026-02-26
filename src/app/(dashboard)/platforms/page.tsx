import { auth } from "../../../../auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PlatformCard } from "@/components/platforms/platform-card";
import { PLATFORMS, type PlatformId } from "@/lib/constants";

export const metadata = { title: "Platforms - PostFlow" };

export default async function PlatformsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const connections = await prisma.platformConnection.findMany({
    where: { userId: session.user.id, isActive: true },
  });

  const connectionMap = new Map(
    connections.map((c) => [c.platform, c])
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Connected Platforms</h2>
        <p className="mt-1 text-gray-600">
          Connect your social media accounts to start publishing. Each platform requires its own
          authorization.
        </p>
      </div>

      <div className="grid gap-4">
        {(Object.keys(PLATFORMS) as PlatformId[]).map((platformId) => (
          <PlatformCard
            key={platformId}
            platformId={platformId}
            connection={connectionMap.get(platformId) ? {
              id: connectionMap.get(platformId)!.id,
              platformUsername: connectionMap.get(platformId)!.platformUsername,
              isActive: connectionMap.get(platformId)!.isActive,
            } : null}
          />
        ))}
      </div>
    </div>
  );
}
