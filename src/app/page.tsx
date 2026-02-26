import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-8 flex items-center justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-2xl font-bold text-white">
            PF
          </div>
        </div>
        <h1 className="text-5xl font-bold tracking-tight text-gray-900">
          PostFlow
        </h1>
        <p className="mt-4 text-xl text-gray-600">
          Publish to Instagram, Facebook, Pinterest, Google Business, TikTok, and YouTube
          — all from one place.
        </p>
        <p className="mt-2 text-gray-500">
          Create once. Publish everywhere. Respect every platform&apos;s rules automatically.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link href="/register">
            <Button size="lg">Get Started</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="lg">Sign In</Button>
          </Link>
        </div>
      </div>

      <div className="mx-auto mt-16 grid max-w-4xl grid-cols-1 gap-6 px-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-3 text-2xl">📱</div>
          <h3 className="font-semibold text-gray-900">6 Platforms</h3>
          <p className="mt-1 text-sm text-gray-500">
            Connect Instagram, Facebook, Pinterest, Google Business, TikTok, and YouTube.
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-3 text-2xl">📝</div>
          <h3 className="font-semibold text-gray-900">One Post, Everywhere</h3>
          <p className="mt-1 text-sm text-gray-500">
            Write once and automatically adapt content to each platform&apos;s rules.
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-3 text-2xl">📅</div>
          <h3 className="font-semibold text-gray-900">Schedule & Publish</h3>
          <p className="mt-1 text-sm text-gray-500">
            Publish now or schedule for later. Track results across all platforms.
          </p>
        </div>
      </div>
    </div>
  );
}
