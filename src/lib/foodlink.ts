import type { Database } from "@/integrations/supabase/types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Donation = Database["public"]["Tables"]["donations"]["Row"];
export type DonationRequest = Database["public"]["Tables"]["donation_requests"]["Row"];
export type AppRole = Database["public"]["Enums"]["app_role"];

export const CATEGORIES = [
  "Bakery",
  "Fresh produce",
  "Dairy & eggs",
  "Prepared meals",
  "Meat & fish",
  "Pantry & dry goods",
  "Beverages",
  "Frozen",
  "Other",
] as const;

export const UNITS = ["kg", "portions", "items", "boxes", "crates", "litres", "loaves", "trays"] as const;

export type RequestStatus = "pending" | "approved" | "declined" | "collected" | "completed" | "cancelled";
export type DonationStatus = "available" | "reserved" | "completed" | "removed";

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  collected: "Collected",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const DONATION_STATUS_LABEL: Record<DonationStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  completed: "Completed",
  removed: "Removed",
};

/** Next step in the collection workflow, if any (pending is handled with approve/decline). */
export function nextCollectionStatus(status: string): RequestStatus | null {
  if (status === "approved") return "collected";
  if (status === "collected") return "completed";
  return null;
}

export function formatDate(iso: string, withTime = false) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, withTime
    ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "numeric", month: "short", year: "numeric" });
}

export function formatQty(q: number, unit: string) {
  return `${Number(q).toLocaleString()} ${unit}`;
}

export function homeForRole(role: AppRole | null): "/donor" | "/org" | "/admin" {
  if (role === "admin") return "/admin";
  if (role === "organization") return "/org";
  return "/donor";
}

export function primaryRole(roles: AppRole[]): AppRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("donor")) return "donor";
  if (roles.includes("organization")) return "organization";
  return null;
}

export const DEMO_PASSWORD = "FoodLinkDemo2026!";
export const DEMO_ACCOUNTS = [
  { email: "bistro@demo.foodlink.app", label: "Green Fork Bistro", kind: "Food donor" },
  { email: "freshmart@demo.foodlink.app", label: "FreshMart Supermarket", kind: "Food donor" },
  { email: "riverside@demo.foodlink.app", label: "Riverside Community Food Bank", kind: "Food organization" },
  { email: "hope@demo.foodlink.app", label: "Hope Kitchen Nonprofit", kind: "Food organization" },
] as const;
