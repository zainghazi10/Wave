import AppPreview from "./_common/app-preview";
import Hero from "./_common/hero";
import Navbar from "./_common/nav-bar";
import { AnimatedBackground } from "@/components/animated-background";
import ClientOnly from "@/components/client-only";

export default function Home() {
  return (
    <main className="min-h-dvh w-full relative bg-black text-white">
      {/* Animated background will go here */}
      <AnimatedBackground />

      {/* Your Content/Components */}
      <div className="relative">
        {/* Your Content/Components */}
        <div className="mx-auto max-w-6xl px-4 py-6 md:py-10">
          {/* Subtle container frame */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 md:p-6 backdrop-blur-sm">
            <Navbar />
            <Hero />
            <ClientOnly>
              <AppPreview />
            </ClientOnly>
          </div>
        </div>
      </div>
    </main>
  );
}
