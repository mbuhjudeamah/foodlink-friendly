import { createServerFn } from "@tanstack/react-start";

// Public on purpose: it only creates the fixed, clearly labelled demo accounts and sample
// rows, is idempotent, and never creates admin accounts.
export const setupDemo = createServerFn({ method: "POST" }).handler(async () => {
  const { initDemo } = await import("./demo.server");
  return initDemo();
});

// Aggregate counts only, no private data.
export const getPublicStats = createServerFn({ method: "GET" }).handler(async () => {
  const { publicStats } = await import("./demo.server");
  try {
    return await publicStats();
  } catch (e) {
    console.error(e);
    return { donors: 0, orgs: 0, donations: 0, completed: 0 };
  }
});
