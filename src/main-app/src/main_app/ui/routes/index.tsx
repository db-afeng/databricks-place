import { createFileRoute } from "@tanstack/react-router";
import { BubbleBackground } from "@/components/backgrounds/bubble";

export const Route = createFileRoute("/")({
  component: () => <Index />,
});

function Index() {
  return (
    <div className="relative h-screen w-screen overflow-hidden flex items-center justify-center">
      <BubbleBackground interactive />
      <div className="relative z-10 text-center max-w-xl px-6">
        <h1 className="text-6xl md:text-7xl font-black bg-gradient-to-r from-red-500 via-orange-400 to-yellow-400 bg-clip-text text-transparent mb-4">
          Databricks Place
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed mb-8">
          This app is shaped by the crowd. Submit a prompt and watch it evolve.
        </p>
        <div className="inline-block px-5 py-2 border rounded-full text-sm text-muted-foreground">
          Iteration #0 &mdash; Seed
        </div>
      </div>
      <div className="absolute inset-0 -z-10 bg-background" />
    </div>
  );
}
