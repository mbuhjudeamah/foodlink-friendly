import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/foodlink/ui";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/foodlink";
import { setupDemo } from "@/lib/demo.functions";

const searchSchema = z.object({
  mode: z.string().optional(),
  type: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Log in or register — FoodLink" },
      { name: "description", content: "Sign in to FoodLink or register as a food donor or food organization." },
      { property: "og:title", content: "Log in or register — FoodLink" },
      { property: "og:description", content: "Join FoodLink as a food donor or food organization." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const registerSchema = z.object({
  account_type: z.enum(["donor", "organization"]),
  org_name: z.string().trim().min(2, "Enter the organization or business name").max(150),
  contact_name: z.string().trim().min(2, "Enter the contact person's name").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  phone: z.string().trim().min(5, "Enter a phone number").max(30),
  location: z.string().trim().min(2, "Enter a location").max(150),
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [tab, setTab] = useState(search.mode === "register" ? "register" : "login");
  const [busy, setBusy] = useState(false);
  const [accountType, setAccountType] = useState<"donor" | "organization">(search.type === "organization" ? "organization" : "donor");
  const [checkEmail, setCheckEmail] = useState(false);
  const runSetup = useServerFn(setupDemo);

  async function signIn(email: string, password: string) {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      toast.error(error.message === "Invalid login credentials" ? "Email or password is incorrect." : error.message);
      return false;
    }
    navigate({ to: "/dashboard", replace: true });
    return true;
  }

  async function onLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await signIn(String(f.get("email") ?? ""), String(f.get("password") ?? ""));
  }

  async function onRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const parsed = registerSchema.safeParse({ ...Object.fromEntries(f), account_type: accountType });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    const { email, password, ...meta } = parsed.data;
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin + "/dashboard", data: meta },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (data.session) navigate({ to: "/dashboard", replace: true });
    else setCheckEmail(true);
  }

  async function demoLogin(email: string) {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: DEMO_PASSWORD });
    if (error) {
      // First use: create the demo accounts and sample records, then retry.
      try {
        await runSetup();
      } catch {
        setBusy(false);
        toast.error("Could not prepare the demo accounts. Please try again."); return;
      }
      setBusy(false);
      await signIn(email, DEMO_PASSWORD); return;
    }
    setBusy(false);
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-4 py-6"><Logo /></div>
      <div className="mx-auto grid max-w-5xl gap-8 px-4 pb-16 md:grid-cols-[1.1fr_1fr]">
        <div className="rounded-2xl border bg-card p-6 shadow-xs sm:p-8">
          {checkEmail ? (
            <div className="py-10 text-center">
              <h1 className="text-2xl font-semibold">Check your email</h1>
              <p className="mt-2 text-muted-foreground">We sent a confirmation link. Open it to activate your FoodLink account, then log in.</p>
              <Button className="mt-6" variant="outline" onClick={() => { setCheckEmail(false); setTab("login"); }}>Back to log in</Button>
            </div>
          ) : (
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Log in</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>
              <TabsContent value="login">
                <form onSubmit={onLogin} className="mt-6 space-y-4">
                  <h1 className="text-2xl font-semibold">Welcome back</h1>
                  <div className="space-y-1.5"><Label htmlFor="login-email">Email</Label><Input id="login-email" name="email" type="email" required autoComplete="email" /></div>
                  <div className="space-y-1.5"><Label htmlFor="login-password">Password</Label><Input id="login-password" name="password" type="password" required autoComplete="current-password" /></div>
                  <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Log in</Button>
                </form>
              </TabsContent>
              <TabsContent value="register">
                <form onSubmit={onRegister} className="mt-6 space-y-4">
                  <h1 className="text-2xl font-semibold">Create your account</h1>
                  <div>
                    <Label>I am registering as</Label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {([["donor", "Food Donor", "Restaurant or supermarket"], ["organization", "Food Organization", "Food bank or nonprofit"]] as const).map(([v, t, d]) => (
                        <button key={v} type="button" onClick={() => setAccountType(v)} aria-pressed={accountType === v}
                          className={`rounded-lg border p-3 text-left transition-colors ${accountType === v ? "border-primary bg-accent" : "hover:bg-muted"}`}>
                          <div className="text-sm font-semibold">{t}</div>
                          <div className="text-xs text-muted-foreground">{d}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5"><Label htmlFor="org_name">{accountType === "donor" ? "Business name" : "Organization name"}</Label><Input id="org_name" name="org_name" required /></div>
                    <div className="space-y-1.5"><Label htmlFor="contact_name">Contact person</Label><Input id="contact_name" name="contact_name" required /></div>
                    <div className="space-y-1.5"><Label htmlFor="reg-email">Email</Label><Input id="reg-email" name="email" type="email" required autoComplete="email" /></div>
                    <div className="space-y-1.5"><Label htmlFor="reg-password">Password</Label><Input id="reg-password" name="password" type="password" required minLength={8} autoComplete="new-password" /></div>
                    <div className="space-y-1.5"><Label htmlFor="phone">Phone number</Label><Input id="phone" name="phone" type="tel" required /></div>
                    <div className="space-y-1.5"><Label htmlFor="location">Location</Label><Input id="location" name="location" placeholder="City, area or address" required /></div>
                  </div>
                  <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Create account</Button>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </div>

        <aside className="rounded-2xl bg-hero p-6 text-hero-foreground sm:p-8">
          <div className="flex items-center gap-2"><Sparkles className="size-5" /><h2 className="text-xl font-semibold">Demonstration accounts</h2></div>
          <p className="mt-2 text-sm text-hero-foreground/75">One-tap access to fictional sample accounts with demo donations and requests. No registration needed.</p>
          <div className="mt-5 space-y-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button key={a.email} disabled={busy} onClick={() => demoLogin(a.email)}
                className="flex w-full items-center justify-between gap-3 rounded-lg bg-sidebar-accent px-4 py-3 text-left transition-colors hover:bg-sidebar-border disabled:opacity-60">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{a.label} (Demo)</span>
                  <span className="block text-xs text-hero-foreground/70">{a.kind}</span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-sidebar-primary">Log in →</span>
              </button>
            ))}
          </div>
          <p className="mt-5 text-xs text-hero-foreground/60">All demo organizations and records are fictional and do not represent real partnerships. <Link to="/" className="underline">Back to home</Link></p>
        </aside>
      </div>
    </div>
  );
}
