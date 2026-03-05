import { ThemeProvider } from "@/components/apx/theme-provider";
import { ChaosOverlay } from "@/components/chaos/ChaosOverlay";
import { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { Toaster } from "sonner";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  component: () => (
    <ThemeProvider defaultTheme="dark" storageKey="apx-ui-theme">
      <ChaosOverlay>
        <Outlet />
      </ChaosOverlay>
      <Toaster richColors />
    </ThemeProvider>
  ),
});
