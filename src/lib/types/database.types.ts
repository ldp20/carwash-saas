export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      plans: {
        Row: { id: string; name: string; label: string; description: string | null; price_monthly: number; created_at: string };
        Insert: { id?: string; name: string; label: string; description?: string | null; price_monthly: number; created_at?: string };
        Update: { id?: string; name?: string; label?: string; description?: string | null; price_monthly?: number; created_at?: string };
        Relationships: [];
      };
      modules: {
        Row: { id: string; key: string; label: string; description: string | null; icon: string | null; sort_order: number; created_at: string };
        Insert: { id?: string; key: string; label: string; description?: string | null; icon?: string | null; sort_order?: number; created_at?: string };
        Update: { id?: string; key?: string; label?: string; description?: string | null; icon?: string | null; sort_order?: number; created_at?: string };
        Relationships: [];
      };
      plan_modules: {
        Row: { plan_id: string; module_id: string };
        Insert: { plan_id: string; module_id: string };
        Update: { plan_id?: string; module_id?: string };
        Relationships: [];
      };
      tenants: {
        Row: { id: string; name: string; slug: string; email: string; phone: string | null; plan_id: string; status: string; trial_ends_at: string | null; max_branches: number | null; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; slug: string; email: string; phone?: string | null; plan_id: string; status?: string; trial_ends_at?: string | null; max_branches?: number | null; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; slug?: string; email?: string; phone?: string | null; plan_id?: string; status?: string; trial_ends_at?: string | null; max_branches?: number | null; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      tenant_modules: {
        Row: { tenant_id: string; module_id: string; enabled: boolean; overridden: boolean };
        Insert: { tenant_id: string; module_id: string; enabled?: boolean; overridden?: boolean };
        Update: { tenant_id?: string; module_id?: string; enabled?: boolean; overridden?: boolean };
        Relationships: [];
      };
      tenant_users: {
        Row: { id: string; tenant_id: string; user_id: string; role: string; branch_id: string | null; is_active: boolean; created_at: string };
        Insert: { id?: string; tenant_id: string; user_id: string; role?: string; branch_id?: string | null; is_active?: boolean; created_at?: string };
        Update: { id?: string; tenant_id?: string; user_id?: string; role?: string; branch_id?: string | null; is_active?: boolean; created_at?: string };
        Relationships: [];
      };
      profiles: {
        Row: { id: string; full_name: string | null; avatar_url: string | null; phone: string | null; is_saas_admin: boolean; created_at: string; updated_at: string };
        Insert: { id: string; full_name?: string | null; avatar_url?: string | null; phone?: string | null; is_saas_admin?: boolean; created_at?: string; updated_at?: string };
        Update: { id?: string; full_name?: string | null; avatar_url?: string | null; phone?: string | null; is_saas_admin?: boolean; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      branches: {
        Row: { id: string; tenant_id: string; name: string; address: string | null; phone: string | null; is_active: boolean; created_at: string };
        Insert: { id?: string; tenant_id: string; name: string; address?: string | null; phone?: string | null; is_active?: boolean; created_at?: string };
        Update: { id?: string; tenant_id?: string; name?: string; address?: string | null; phone?: string | null; is_active?: boolean; created_at?: string };
        Relationships: [];
      };
      vehicle_types: {
        Row: { id: string; tenant_id: string; name: string; icon: string | null; sort_order: number };
        Insert: { id?: string; tenant_id: string; name: string; icon?: string | null; sort_order?: number };
        Update: { id?: string; tenant_id?: string; name?: string; icon?: string | null; sort_order?: number };
        Relationships: [];
      };
      services: {
        Row: { id: string; tenant_id: string; name: string; description: string | null; duration_min: number | null; is_active: boolean; created_at: string };
        Insert: { id?: string; tenant_id: string; name: string; description?: string | null; duration_min?: number | null; is_active?: boolean; created_at?: string };
        Update: { id?: string; tenant_id?: string; name?: string; description?: string | null; duration_min?: number | null; is_active?: boolean; created_at?: string };
        Relationships: [];
      };
      service_prices: {
        Row: { id: string; service_id: string; tenant_id: string; vehicle_type_id: string; price: number };
        Insert: { id?: string; service_id: string; tenant_id: string; vehicle_type_id: string; price?: number };
        Update: { id?: string; service_id?: string; tenant_id?: string; vehicle_type_id?: string; price?: number };
        Relationships: [];
      };
      combos: {
        Row: { id: string; tenant_id: string; name: string; price: number; is_active: boolean };
        Insert: { id?: string; tenant_id: string; name: string; price?: number; is_active?: boolean };
        Update: { id?: string; tenant_id?: string; name?: string; price?: number; is_active?: boolean };
        Relationships: [];
      };
      combo_services: {
        Row: { combo_id: string; service_id: string };
        Insert: { combo_id: string; service_id: string };
        Update: { combo_id?: string; service_id?: string };
        Relationships: [];
      };
      customers: {
        Row: { id: string; tenant_id: string; full_name: string; phone: string | null; email: string | null; license_plates: string[] | null; loyalty_points: number; notes: string | null; created_at: string };
        Insert: { id?: string; tenant_id: string; full_name: string; phone?: string | null; email?: string | null; license_plates?: string[] | null; loyalty_points?: number; notes?: string | null; created_at?: string };
        Update: { id?: string; tenant_id?: string; full_name?: string; phone?: string | null; email?: string | null; license_plates?: string[] | null; loyalty_points?: number; notes?: string | null; created_at?: string };
        Relationships: [];
      };
      loyalty_transactions: {
        Row: { id: string; tenant_id: string; customer_id: string; ticket_id: string | null; points: number; reason: string | null; created_at: string };
        Insert: { id?: string; tenant_id: string; customer_id: string; ticket_id?: string | null; points: number; reason?: string | null; created_at?: string };
        Update: { id?: string; tenant_id?: string; customer_id?: string; ticket_id?: string | null; points?: number; reason?: string | null; created_at?: string };
        Relationships: [];
      };
      employees: {
        Row: { id: string; tenant_id: string; user_id: string | null; full_name: string; phone: string | null; role: string; branch_id: string | null; salary: number | null; is_active: boolean; hired_at: string | null; created_at: string };
        Insert: { id?: string; tenant_id: string; user_id?: string | null; full_name: string; phone?: string | null; role?: string; branch_id?: string | null; salary?: number | null; is_active?: boolean; hired_at?: string | null; created_at?: string };
        Update: { id?: string; tenant_id?: string; user_id?: string | null; full_name?: string; phone?: string | null; role?: string; branch_id?: string | null; salary?: number | null; is_active?: boolean; hired_at?: string | null; created_at?: string };
        Relationships: [];
      };
      schedules: {
        Row: { id: string; tenant_id: string; employee_id: string; branch_id: string; day_of_week: number; start_time: string; end_time: string };
        Insert: { id?: string; tenant_id: string; employee_id: string; branch_id: string; day_of_week: number; start_time: string; end_time: string };
        Update: { id?: string; tenant_id?: string; employee_id?: string; branch_id?: string; day_of_week?: number; start_time?: string; end_time?: string };
        Relationships: [];
      };
      appointments: {
        Row: { id: string; tenant_id: string; branch_id: string; customer_id: string; vehicle_type_id: string | null; license_plate: string | null; service_ids: string[] | null; scheduled_at: string; duration_min: number | null; status: string; notes: string | null; employee_id: string | null; created_at: string };
        Insert: { id?: string; tenant_id: string; branch_id: string; customer_id: string; vehicle_type_id?: string | null; license_plate?: string | null; service_ids?: string[] | null; scheduled_at: string; duration_min?: number | null; status?: string; notes?: string | null; employee_id?: string | null; created_at?: string };
        Update: { id?: string; tenant_id?: string; branch_id?: string; customer_id?: string; vehicle_type_id?: string | null; license_plate?: string | null; service_ids?: string[] | null; scheduled_at?: string; duration_min?: number | null; status?: string; notes?: string | null; employee_id?: string | null; created_at?: string };
        Relationships: [];
      };
      tickets: {
        Row: { id: string; tenant_id: string; branch_id: string; ticket_number: string; customer_id: string | null; appointment_id: string | null; vehicle_type_id: string | null; license_plate: string | null; subtotal: number; discount: number; total: number; payment_method: string; payment_status: string; cashier_id: string | null; notes: string | null; created_at: string };
        Insert: { id?: string; tenant_id: string; branch_id: string; ticket_number: string; customer_id?: string | null; appointment_id?: string | null; vehicle_type_id?: string | null; license_plate?: string | null; subtotal?: number; discount?: number; total?: number; payment_method?: string; payment_status?: string; cashier_id?: string | null; notes?: string | null; created_at?: string };
        Update: { id?: string; tenant_id?: string; branch_id?: string; ticket_number?: string; customer_id?: string | null; appointment_id?: string | null; vehicle_type_id?: string | null; license_plate?: string | null; subtotal?: number; discount?: number; total?: number; payment_method?: string; payment_status?: string; cashier_id?: string | null; notes?: string | null; created_at?: string };
        Relationships: [];
      };
      ticket_items: {
        Row: { id: string; ticket_id: string; tenant_id: string; type: string; reference_id: string | null; name: string; price: number; quantity: number };
        Insert: { id?: string; ticket_id: string; tenant_id: string; type: string; reference_id?: string | null; name: string; price?: number; quantity?: number };
        Update: { id?: string; ticket_id?: string; tenant_id?: string; type?: string; reference_id?: string | null; name?: string; price?: number; quantity?: number };
        Relationships: [];
      };
      cash_registers: {
        Row: { id: string; tenant_id: string; branch_id: string; cashier_id: string | null; opened_at: string; closed_at: string | null; opening_amount: number; closing_amount: number | null; expected_amount: number | null; difference: number | null; status: string; notes: string | null };
        Insert: { id?: string; tenant_id: string; branch_id: string; cashier_id?: string | null; opened_at?: string; closed_at?: string | null; opening_amount?: number; closing_amount?: number | null; expected_amount?: number | null; difference?: number | null; status?: string; notes?: string | null };
        Update: { id?: string; tenant_id?: string; branch_id?: string; cashier_id?: string | null; opened_at?: string; closed_at?: string | null; opening_amount?: number; closing_amount?: number | null; expected_amount?: number | null; difference?: number | null; status?: string; notes?: string | null };
        Relationships: [];
      };
      products: {
        Row: { id: string; tenant_id: string; name: string; sku: string | null; unit: string | null; stock_quantity: number; min_stock: number; cost_price: number | null; sale_price: number | null; category: string | null; is_active: boolean; created_at: string };
        Insert: { id?: string; tenant_id: string; name: string; sku?: string | null; unit?: string | null; stock_quantity?: number; min_stock?: number; cost_price?: number | null; sale_price?: number | null; category?: string | null; is_active?: boolean; created_at?: string };
        Update: { id?: string; tenant_id?: string; name?: string; sku?: string | null; unit?: string | null; stock_quantity?: number; min_stock?: number; cost_price?: number | null; sale_price?: number | null; category?: string | null; is_active?: boolean; created_at?: string };
        Relationships: [];
      };
      inventory_movements: {
        Row: { id: string; tenant_id: string; product_id: string; type: string; quantity: number; reference_id: string | null; notes: string | null; employee_id: string | null; created_at: string };
        Insert: { id?: string; tenant_id: string; product_id: string; type: string; quantity: number; reference_id?: string | null; notes?: string | null; employee_id?: string | null; created_at?: string };
        Update: { id?: string; tenant_id?: string; product_id?: string; type?: string; quantity?: number; reference_id?: string | null; notes?: string | null; employee_id?: string | null; created_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
