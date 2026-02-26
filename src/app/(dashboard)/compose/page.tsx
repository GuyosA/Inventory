import { auth } from "../../../../auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PostComposer } from "@/components/compose/post-composer";

export const metadata = { title: "Create Post - PostFlow" };

export default async function ComposePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const connections = await prisma.platformConnection.findMany({
    where: { userId: session.user.id, isActive: true },
    select: {
      id: true,
      platform: true,
      platformUsername: true,
    },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Create Post</h2>
        <p className="mt-1 text-gray-600">
          Write once, publish to all your connected platforms.
        </p>
      </div>
      <PostComposer connections={connections} />
    </div>
  );
}
