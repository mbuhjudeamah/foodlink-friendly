import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { DEMO_PASSWORD } from "./foodlink";

const ACCOUNTS = [
  { key: "bistro", email: "bistro@demo.foodlink.app", account_type: "donor", org_name: "Green Fork Bistro (Demo)", contact_name: "Lena Ortiz", phone: "+1 555 0101", location: "Downtown, 12 Market St" },
  { key: "freshmart", email: "freshmart@demo.foodlink.app", account_type: "donor", org_name: "FreshMart Supermarket (Demo)", contact_name: "Sam Patel", phone: "+1 555 0102", location: "Northside, 80 Elm Ave" },
  { key: "riverside", email: "riverside@demo.foodlink.app", account_type: "organization", org_name: "Riverside Community Food Bank (Demo)", contact_name: "Grace Mensah", phone: "+1 555 0201", location: "Riverside, 4 Harbor Rd" },
  { key: "hope", email: "hope@demo.foodlink.app", account_type: "organization", org_name: "Hope Kitchen Nonprofit (Demo)", contact_name: "David Kim", phone: "+1 555 0202", location: "Eastgate, 27 Oak Ln" },
] as const;

type Key = (typeof ACCOUNTS)[number]["key"];

async function ensureAccounts(): Promise<Record<Key, string>> {
  const ids = {} as Record<Key, string>;
  const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw new Error("Could not list users");
  for (const a of ACCOUNTS) {
    const existing = list.users.find((u) => u.email === a.email);
    if (existing) {
      ids[a.key] = existing.id;
      continue;
    }
    const { data, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: a.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      app_metadata: { is_demo: true },
      user_metadata: {
        account_type: a.account_type,
        org_name: a.org_name,
        contact_name: a.contact_name,
        phone: a.phone,
        location: a.location,
      },
    });
    if (createError || !data.user) throw new Error(`Could not create demo account ${a.email}`);
    ids[a.key] = data.user.id;
  }
  return ids;
}

function inDays(days: number, hour = 18) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export async function initDemo() {
  const ids = await ensureAccounts();
  const { count } = await supabaseAdmin
    .from("donations")
    .select("id", { count: "exact", head: true })
    .eq("is_demo", true);
  if ((count ?? 0) > 0) return { created: false };

  const rows = [
    { donor_id: ids.bistro, food_name: "Vegetable lasagna trays", category: "Prepared meals", description: "Freshly cooked today, sealed and labelled. Contains dairy and gluten.", quantity: 24, unit: "portions", pickup_location: "Green Fork Bistro, 12 Market St (back entrance)", deadline: inDays(1, 21), storage_info: "Keep refrigerated below 5°C", status: "available" },
    { donor_id: ids.bistro, food_name: "Sourdough loaves", category: "Bakery", description: "Baked this morning, unsold at close.", quantity: 18, unit: "loaves", pickup_location: "Green Fork Bistro, 12 Market St", deadline: inDays(1, 12), storage_info: "Room temperature, dry place", status: "available" },
    { donor_id: ids.freshmart, food_name: "Mixed seasonal vegetables", category: "Fresh produce", description: "Carrots, peppers, courgettes and onions. Cosmetic blemishes only.", quantity: 40, unit: "kg", pickup_location: "FreshMart loading bay, 80 Elm Ave", deadline: inDays(2), storage_info: "Cool and dry", status: "available" },
    { donor_id: ids.freshmart, food_name: "Yogurt multipacks", category: "Dairy & eggs", description: "Best before in 3 days.", quantity: 60, unit: "items", pickup_location: "FreshMart loading bay, 80 Elm Ave", deadline: inDays(2, 10), storage_info: "Refrigerated 0–5°C", status: "available" },
    { donor_id: ids.freshmart, food_name: "Canned beans and tomatoes", category: "Pantry & dry goods", description: "Dented cans, contents unaffected.", quantity: 12, unit: "boxes", pickup_location: "FreshMart loading bay, 80 Elm Ave", deadline: inDays(5), storage_info: "Room temperature", status: "available" },
    { donor_id: ids.bistro, food_name: "Chicken curry with rice", category: "Prepared meals", description: "Mild curry, halal chicken.", quantity: 30, unit: "portions", pickup_location: "Green Fork Bistro, 12 Market St", deadline: inDays(1, 20), storage_info: "Refrigerated, reheat to 75°C", status: "reserved" },
    { donor_id: ids.freshmart, food_name: "Fresh fruit crates", category: "Fresh produce", description: "Apples, oranges and bananas.", quantity: 8, unit: "crates", pickup_location: "FreshMart loading bay, 80 Elm Ave", deadline: inDays(-2), storage_info: "Cool place", status: "completed" },
  ].map((r) => ({ ...r, is_demo: true }));

  const { data: donations, error } = await supabaseAdmin.from("donations").insert(rows).select("id, food_name");
  if (error || !donations) throw new Error("Could not create demo donations");
  const byName = (n: string) => donations.find((d) => d.food_name === n)?.id ?? "";

  const { error: reqError } = await supabaseAdmin.from("donation_requests").insert([
    { donation_id: byName("Mixed seasonal vegetables"), organization_id: ids.riverside, requested_quantity: 25, note: "For our Saturday family pantry.", status: "pending", is_demo: true },
    { donation_id: byName("Yogurt multipacks"), organization_id: ids.hope, requested_quantity: 60, note: "Breakfast programme.", status: "pending", is_demo: true },
    { donation_id: byName("Chicken curry with rice"), organization_id: ids.hope, requested_quantity: 30, note: "Evening meal service.", status: "approved", is_demo: true },
    { donation_id: byName("Fresh fruit crates"), organization_id: ids.riverside, requested_quantity: 8, note: "", status: "completed", is_demo: true },
  ]);
  if (reqError) throw new Error("Could not create demo requests");
  return { created: true };
}

export async function publicStats() {
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [donors, orgs, donations, completed] = await Promise.all([
    count(supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).eq("account_type", "donor")),
    count(supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).eq("account_type", "organization")),
    count(supabaseAdmin.from("donations").select("id", { count: "exact", head: true }).neq("status", "removed")),
    count(supabaseAdmin.from("donation_requests").select("id", { count: "exact", head: true }).eq("status", "completed")),
  ]);
  return { donors, orgs, donations, completed };
}
