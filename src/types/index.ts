export type PropertyType = 'departamento' | 'casa' | 'terreno' | 'oficina' | 'local';
export type PropertyStatus = 'activa' | 'reservada' | 'vendida';
export type LeadStatus = 'nuevo' | 'contactado' | 'visita' | 'cerrado';
export type AppointmentStatus = 'programada' | 'completada' | 'cancelada';
export type VisitType = 'presencial' | 'virtual';

export type TenantPlan = 'standard' | 'pro';
export type TenantStatus = 'active' | 'suspended';
export type SubscriptionCycle = 'mensual' | 'trimestral' | 'semestral' | 'anual';
export type SubscriptionStatus = 'al_dia' | 'por_vencer' | 'vencido' | 'gracia';

export interface SubscriptionPayment {
  id: string;
  tenant_id: string;
  amount_pen: number;
  period_start: string;
  period_end: string;
  payment_date: string;
  payment_method: 'transferencia_bcp' | 'yape_plin' | 'tarjeta' | 'factura_sunat';
  receipt_number: string;
  receipt_image_url?: string;
  notes?: string;
  status: 'aprobado' | 'pendiente' | 'anulado';
}

export interface ManagedLocation {
  id: string;
  city: string;
  districts: string[];
}

export interface Tenant {
  id: string;
  name: string; // e.g. "Valeria Mendoza Inmobiliaria"
  slug: string; // e.g. "valeria-mendoza"
  agent_name: string;
  email: string;
  phone: string;
  avatar_url: string;
  brand_logo_url?: string;
  cover_image_url?: string;
  bio: string;
  location: string; // "Arequipa, Perú"
  managed_locations?: ManagedLocation[];
  created_at: string;
  username?: string;
  password?: string;
  plan?: TenantPlan;
  status?: TenantStatus;
  properties_limit?: number;
  // Campos de Periodos de Pago y Suscripción
  subscription_status?: SubscriptionStatus;
  subscription_cycle?: SubscriptionCycle;
  subscription_price_pen?: number;
  subscription_start?: string; // YYYY-MM-DD
  subscription_end?: string;   // YYYY-MM-DD
  next_billing_date?: string;  // YYYY-MM-DD
  last_payment_date?: string;  // YYYY-MM-DD
  payment_history?: SubscriptionPayment[];
}

export type UserRole = 'superadmin' | 'admin' | 'agent' | 'assistant';
export type UserStatus = 'active' | 'suspended';

export interface User {
  id: string;
  tenant_id: string; // ID del tenant o 'global' para superadmin
  email: string;
  username?: string;
  password?: string;
  role: UserRole;
  full_name: string;
  created_at: string;
  phone?: string;
  status?: UserStatus;
  avatar_url?: string;
  last_login?: string;
}

export interface Property {
  id: string;
  tenant_id: string;
  title: string;
  slug: string;
  description: string;
  property_type: PropertyType;
  status: PropertyStatus;
  price_pen: number; // Moneda en Soles (PEN S/.)
  currency?: string;
  bedrooms: number;
  bathrooms: number;
  area_m2: number;
  district: string; // "Yanahuara", "Cayma", "Cerro Colorado", etc.
  address: string;
  image_url: string;
  gallery_urls: string[];
  featured: boolean;
  created_at: string;
  parking_spots?: number;
  floor?: string;
  maintenance_pen?: number;
  operation_type?: 'venta' | 'alquiler';
  amenities?: string[];
}

export interface Lead {
  id: string;
  tenant_id: string;
  full_name: string;
  phone: string;
  email: string;
  status: LeadStatus;
  budget_pen: number;
  interested_property_id?: string;
  notes: string;
  source: string;
  created_at: string;
}

export interface Appointment {
  id: string;
  tenant_id: string;
  lead_id: string;
  property_id: string;
  scheduled_at: string; // ISO date string
  time_slot: string; // "10:30 AM"
  status: AppointmentStatus;
  visit_type: VisitType;
  notes: string;
  created_at: string;
}
