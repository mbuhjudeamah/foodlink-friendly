import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Leaf, ImageOff } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DONATION_STATUS_LABEL, REQUEST_STATUS_LABEL, type DonationStatus, type RequestStatus } from "@/lib/foodlink";
import { cn } from "@/lib/utils";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className={cn("grid size-9 place-items-center rounded-lg", light ? "bg-sidebar-primary text-sidebar-primary-foreground" : "bg-primary text-primary-foreground")}>
        <Leaf className="size-5" />
      </span>
      <span className={cn("font-display text-xl font-semibold", light ? "text-sidebar-foreground" : "text-foreground")}>FoodLink</span>
    </Link>
  );
}

const STATUS_CLASS: Record<string, string> = {
  pending: "bg-status-pending text-status-pending-foreground",
  approved: "bg-status-approved text-status-approved-foreground",
  reserved: "bg-status-approved text-status-approved-foreground",
  declined: "bg-status-declined text-status-declined-foreground",
  removed: "bg-status-declined text-status-declined-foreground",
  cancelled: "bg-muted text-muted-foreground",
  collected: "bg-status-collected text-status-collected-foreground",
  completed: "bg-status-completed text-status-completed-foreground",
  available: "bg-status-completed text-status-completed-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  const label =
    REQUEST_STATUS_LABEL[status as RequestStatus] ?? DONATION_STATUS_LABEL[status as DonationStatus] ?? status;
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_CLASS[status] ?? "bg-muted text-muted-foreground")}>
      {label}
    </span>
  );
}

export function DemoTag() {
  return <span className="rounded border border-dashed border-primary/40 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">Demo</span>;
}

export function StatCard({ label, value, icon }: { label: string; value: number | string; icon: ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-primary">{icon}</span>
      </div>
      <div className="mt-3 font-display text-3xl font-semibold">{value}</div>
    </div>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed bg-card p-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function DonationImage({ path, className }: { path: string | null; className?: string }) {
  const { data } = useQuery({
    queryKey: ["image", path],
    enabled: !!path,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase.storage.from("donation-images").createSignedUrl(path ?? "", 3600);
      return data?.signedUrl ?? null;
    },
  });
  if (!path || !data)
    return (
      <div className={cn("grid place-items-center bg-secondary text-secondary-foreground/50", className)}>
        <ImageOff className="size-6" />
      </div>
    );
  return <img src={data} alt="" loading="lazy" className={cn("object-cover", className)} />;
}
