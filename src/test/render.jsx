import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TooltipProvider } from "../components/ui/Tooltip";
import { createQueryClient } from "../lib/queryClient";

/** Renders with the app-level providers needed by UI kit components. */
export function renderUi(ui, { queryClient = createQueryClient({ queries: { retry: false } }), ...options } = {}) {
  const user = userEvent.setup();
  const result = render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={0}>{ui}</TooltipProvider>
    </QueryClientProvider>,
    options,
  );
  return { user, queryClient, ...result };
}
