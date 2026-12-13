import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/foodlink/ui";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — FoodLink" }, { name: "description", content: "Your FoodLink dashboard." }, { property: "og:title", content: "Dashboard — FoodLink" }, { property: "og:description", content: "Your FoodLink dashboard." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Logo />
      <h1 className="mt-8 text-3xl font-semibold">You're signed in</h1>
      <p className="mt-2 text-muted-foreground">The donor, organization and admin dashboards are still being built.</p>
      <Button className="mt-6" variant="outline" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/auth", replace: true }); }}>Log out</Button>
    </div>
  );
}
