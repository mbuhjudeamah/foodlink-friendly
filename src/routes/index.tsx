import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { ArrowRight, Building2, HandHeart, PackageCheck, Store, Truck, Search, ClipboardCheck } from "lucide-react";
import heroAsset from "@/assets/hero.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/foodlink/ui";
import { getPublicStats } from "@/lib/demo.functions";

const statsQuery = queryOptions({ queryKey: ["public-stats"], queryFn: () => getPublicStats() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FoodLink — Connecting Surplus Food to Those Who Need It" },
      { name: "description", content: "Restaurants and supermarkets publish surplus edible food; food banks and nonprofits request and collect it." },
      { property: "og:title", content: "FoodLink — Connecting Surplus Food to Those Who Need It" },
      { property: "og:description", content: "A coordination platform for surplus food donations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(statsQuery),
  component: Index,
});

const steps = [
  { icon: Store, title: "Businesses publish surplus", text: "Restaurants and supermarkets list edible surplus food with quantity, pickup location and collection deadline." },
  { icon: Search, title: "Organizations request", text: "Registered food banks and nonprofits browse available donations and request what they can distribute." },
  { icon: ClipboardCheck, title: "Approve, collect, track", text: "Donors approve requests, food is collected, and every step is tracked through to completion." },
];

function Index() {
  const { data: stats } = useSuspenseQuery(statsQuery);
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Logo />
          <nav className="flex items-center gap-2 sm:gap-5 text-sm">
            <a href="#how" className="hidden text-muted-foreground hover:text-foreground sm:block">How it works</a>
            <a href="#impact" className="hidden text-muted-foreground hover:text-foreground sm:block">Impact</a>
            <Button asChild variant="ghost" size="sm"><Link to="/auth">Log in</Link></Button>
            <Button asChild size="sm"><Link to="/auth" search={{ mode: "register" }}>Register</Link></Button>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
        <div>
          <p className="mb-4 inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">Connecting Surplus Food to Those Who Need It.</p>
          <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">Good food shouldn't go to waste while people go hungry.</h1>
          <p className="mt-5 text-lg text-muted-foreground">
            FoodLink connects restaurants and supermarkets that have surplus edible food with registered food banks and nonprofits that get it to people experiencing food insecurity.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg"><Link to="/auth" search={{ mode: "register", type: "donor" }}><HandHeart /> Donate Surplus Food</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/auth" search={{ mode: "register", type: "organization" }}><Search /> Find Food Donations</Link></Button>
          </div>
        </div>
        <img src={heroAsset.url} alt="Volunteers unloading crates of fresh food at a community food bank" fetchPriority="high" width={1472} height={1104} className="aspect-[4/3] w-full rounded-2xl object-cover shadow-lg" />
      </section>

      <section className="bg-hero text-hero-foreground">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold">The problem</h2>
            <p className="mt-3 text-hero-foreground/80">Every day, businesses throw away food that is still safe to eat — often because there is no quick, reliable way to tell local food organizations it's available before it expires.</p>
          </div>
          <div>
            <h2 className="text-3xl font-semibold">Our solution</h2>
            <p className="mt-3 text-hero-foreground/80">FoodLink gives donors a two-minute way to publish surplus, and gives food organizations one place to discover, request and coordinate collection — with clear status at every step.</p>
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-semibold">How FoodLink works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-2xl border bg-card p-6">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">{i + 1}</span>
                <s.icon className="size-6 text-primary" />
              </div>
              <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-secondary p-6">
            <h3 className="text-xl font-semibold">For food donors</h3>
            <ul className="mt-3 space-y-2 text-sm text-secondary-foreground">
              <li>• Publish a donation with photo, quantity and pickup deadline</li>
              <li>• Review and approve requests from verified organizations</li>
              <li>• Track each donation from collection to completion</li>
            </ul>
          </div>
          <div className="rounded-2xl bg-secondary p-6">
            <h3 className="text-xl font-semibold">For food organizations</h3>
            <ul className="mt-3 space-y-2 text-sm text-secondary-foreground">
              <li>• Search and filter available donations nearby</li>
              <li>• Request donations in one tap</li>
              <li>• See approvals and collection details as they happen</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="impact" className="border-t bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-3xl font-semibold">Platform activity</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Live counts from the FoodLink database. <strong>These currently include demonstration accounts and sample records</strong> — they do not represent real partnerships or food actually distributed.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: "Registered donors", value: stats.donors, icon: Store },
              { label: "Food organizations", value: stats.orgs, icon: Building2 },
              { label: "Donations listed", value: stats.donations, icon: Truck },
              { label: "Completed collections", value: stats.completed, icon: PackageCheck },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border bg-background p-5">
                <s.icon className="size-5 text-primary" />
                <div className="mt-3 font-display text-3xl font-semibold">{s.value}</div>
                <div className="text-sm text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <Button asChild size="lg"><Link to="/auth">Get started <ArrowRight /></Link></Button>
          </div>
        </div>
      </section>

      <footer className="bg-hero text-hero-foreground">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div>
            <Logo light />
            <p className="mt-3 text-sm text-hero-foreground/70">Connecting Surplus Food to Those Who Need It.</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold">Platform</p>
            <ul className="mt-2 space-y-1 text-hero-foreground/70">
              <li><a href="#how" className="hover:text-hero-foreground">How it works</a></li>
              <li><Link to="/auth" className="hover:text-hero-foreground">Log in</Link></li>
              <li><Link to="/auth" search={{ mode: "register" }} className="hover:text-hero-foreground">Register</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-semibold">Contact</p>
            <p className="mt-2 text-hero-foreground/70">hello@foodlink.example</p>
            <p className="mt-4 text-xs text-hero-foreground/60">FoodLink is a demonstration platform. Sample organizations shown are fictional.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
