// Explicit result types for Supabase queries with joins
// These avoid TypeScript inference issues when not using Supabase CLI generated types

export type TenantWithPlan = {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string | null;
  plan_id: string;
  status: string;
  trial_ends_at: string | null;
  max_branches: number | null;
  created_at: string;
  updated_at: string;
  plans: { id: string; name: string; label: string } | null;
};

export type TenantUserWithTenant = {
  id: string;
  tenant_id: string;
  user_id: string;
  role: string;
  branch_id: string | null;
  is_active: boolean;
  tenants: { id: string; name: string; slug: string; status: string; plan_id: string; plans: { name: string; label: string } } | null;
};

export type TenantUserWithProfile = {
  id: string;
  tenant_id: string;
  user_id: string;
  role: string;
  branch_id: string | null;
  is_active: boolean;
  profiles: { full_name: string | null } | null;
};

export type TicketWithRelations = {
  id: string;
  tenant_id: string;
  branch_id: string;
  ticket_number: string;
  customer_id: string | null;
  appointment_id: string | null;
  vehicle_type_id: string | null;
  license_plate: string | null;
  subtotal: number;
  discount: number;
  total: number;
  payment_method: string;
  payment_status: string;
  cashier_id: string | null;
  notes: string | null;
  created_at: string;
  vehicle_types: { name: string } | null;
};

export type AppointmentWithRelations = {
  id: string;
  tenant_id: string;
  branch_id: string;
  customer_id: string;
  vehicle_type_id: string | null;
  license_plate: string | null;
  service_ids: string[] | null;
  scheduled_at: string;
  duration_min: number | null;
  status: string;
  notes: string | null;
  employee_id: string | null;
  created_at: string;
  customers: { full_name: string } | null;
  vehicle_types: { name: string } | null;
};

export type ServiceWithPrices = {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  duration_min: number | null;
  is_active: boolean;
  created_at: string;
};

export type ServicePriceWithService = {
  service_id: string;
  vehicle_type_id: string;
  price: number;
  services: { id: string; name: string };
};

export type EmployeeWithBranch = {
  id: string;
  tenant_id: string;
  user_id: string | null;
  full_name: string;
  phone: string | null;
  role: string;
  branch_id: string | null;
  salary: number | null;
  is_active: boolean;
  hired_at: string | null;
  created_at: string;
  branches: { name: string } | null;
};

export type InventoryMovementWithProduct = {
  id: string;
  tenant_id: string;
  product_id: string;
  type: string;
  quantity: number;
  reference_id: string | null;
  notes: string | null;
  employee_id: string | null;
  created_at: string;
  products: { name: string } | null;
};

export type PlanWithModules = {
  id: string;
  name: string;
  label: string;
  description: string | null;
  price_monthly: number;
  created_at: string;
  plan_modules: Array<{ modules: { key: string; label: string; sort_order: number } }>;
};
