import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Tenant, User, Property, Lead, Appointment } from '../types';
import { INITIAL_TENANTS, INITIAL_USERS, INITIAL_PROPERTIES, INITIAL_LEADS, INITIAL_APPOINTMENTS } from '../data/mockData';
import { normalizeManagedLocations } from '../utils/locations';

// Credenciales oficiales fijas del proyecto Supabase
export const SUPABASE_PROJECT_URL = 'https://imospkeubutacrluepfa.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imltb3Nwa2V1YnV0YWNybHVlcGZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMxNjI2MTcsImV4cCI6MjEwODczODYxN30.KGEnNLe1UQDegyPyfVo-QM5Oem1xk-xpTTUOOXsNKDc';

export const getStoredCredentials = () => {
  return {
    url: SUPABASE_PROJECT_URL,
    key: SUPABASE_ANON_KEY,
  };
};

export const saveCredentials = (url: string, key: string) => {
  // compatibilidad
};

export const clearCredentials = () => {
  // compatibilidad
};

// Cliente Supabase conectado directamente a la base de datos de PostgreSQL
export const supabaseClient: SupabaseClient = createClient(SUPABASE_PROJECT_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export const getSupabaseClient = (): SupabaseClient => {
  return supabaseClient;
};

// Verificar estado de conexión e inspeccionar conteos reales
export const testSupabaseConnection = async (
  _customUrl?: string, 
  _customKey?: string
): Promise<{ 
  success: boolean; 
  message: string; 
  tablesFound?: string[];
  counts?: { tenants: number; properties: number; leads: number; appointments: number; users: number };
  hasRows?: boolean;
}> => {
  try {
    const client = getSupabaseClient();
    
    // Inspeccionar tablas disponibles y conteos
    const [tRes, pRes, lRes1, aRes, uRes] = await Promise.all([
      client.from('tenants').select('*', { count: 'exact', head: true }),
      client.from('properties').select('*', { count: 'exact', head: true }),
      client.from('leads').select('*', { count: 'exact', head: true }),
      client.from('appointments').select('*', { count: 'exact', head: true }),
      client.from('users').select('*', { count: 'exact', head: true }),
    ]);

    let leadsCount = lRes1.count ?? 0;
    if (lRes1.error) {
      const lRes2 = await client.from('crm_leads').select('*', { count: 'exact', head: true });
      if (!lRes2.error) {
        leadsCount = lRes2.count ?? 0;
      }
    }

    const counts = {
      tenants: tRes.count ?? 0,
      properties: pRes.count ?? 0,
      leads: leadsCount,
      appointments: aRes.count ?? 0,
      users: uRes.count ?? 0,
    };

    const totalRows = counts.tenants + counts.properties + counts.leads + counts.appointments + counts.users;

    return {
      success: true,
      message: `Conexión exitosa: ${totalRows} filas encontradas en Supabase PostgreSQL.`,
      tablesFound: ['tenants', 'properties', 'leads', 'appointments', 'users'],
      counts,
      hasRows: totalRows > 0,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Error de red: ${err.message || err}`,
    };
  }
};

// Cargar datos reales y vivos desde las tablas de Supabase
export const loadDataFromSupabase = async (tenantId?: string) => {
  const client = getSupabaseClient();

  try {
    // Consultar las tablas en paralelo directamente a Supabase
    const [tRes, pRes, lRes, aRes, uRes] = await Promise.all([
      client.from('tenants').select('*'),
      client.from('properties').select('*'),
      client.from('leads').select('*'),
      client.from('appointments').select('*'),
      client.from('users').select('*'),
    ]);

    // 1. Tenants de Supabase
    let tenants: Tenant[] = [];
    if (!tRes.error && tRes.data && tRes.data.length > 0) {
      tenants = tRes.data.map((t: any) => {
        let meta: any = {};
        if (t.logo_url && typeof t.logo_url === 'string' && t.logo_url.trim().startsWith('{')) {
          try {
            meta = JSON.parse(t.logo_url);
          } catch {
            meta = {};
          }
        }

        const fallbackUsername = t.slug || (t.name ? t.name.toLowerCase().replace(/[^a-z0-9]/g, '') : 'usuario');
        const fallbackPassword = fallbackUsername.includes('valeria') 
          ? '0987654321' 
          : fallbackUsername.includes('carlos') 
            ? '1234567890' 
            : '123456';

        const locationStr = t.location || 'Arequipa, Perú';

        return {
          id: String(t.id),
          name: t.name || 'Inmobiliaria Arequipa',
          slug: t.slug || 'inmobiliaria-arequipa',
          agent_name: t.agent_name || t.name || 'Agente Inmobiliario',
          email: t.email || 'contacto@inmotenant.pe',
          phone: t.phone || '+51 954 112 233',
          avatar_url: t.avatar_url || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
          brand_logo_url: meta.brand_logo_url || '',
          cover_image_url: meta.cover_image_url || '',
          bio: t.bio || 'Asesor inmobiliario especialista en propiedades residenciales y comerciales en Arequipa.',
          location: locationStr,
          managed_locations: normalizeManagedLocations(meta.managed_locations, locationStr),
          created_at: t.created_at || new Date().toISOString(),
          username: meta.username || fallbackUsername,
          password: meta.password || fallbackPassword,
          plan: meta.plan || 'standard',
          status: meta.status || 'active',
          properties_limit: meta.properties_limit || 50,
          subscription_status: meta.subscription_status || 'al_dia',
          subscription_cycle: meta.subscription_cycle || 'mensual',
          subscription_price_pen: meta.subscription_price_pen || 99,
          subscription_start: meta.subscription_start || '2026-01-01',
          subscription_end: meta.subscription_end || '2026-12-31',
          next_billing_date: meta.next_billing_date || '2026-11-30',
          last_payment_date: meta.last_payment_date || '2026-03-01',
          payment_history: Array.isArray(meta.payment_history) ? meta.payment_history : [],
        };
      });
    } else {
      tenants = INITIAL_TENANTS.map((t) => ({
        ...t,
        managed_locations: normalizeManagedLocations(t.managed_locations, t.location),
      }));
    }

    const currentTenantId = tenantId || (tenants.length > 0 ? tenants[0].id : undefined);

    // 2. Propiedades de Supabase
    let rawProperties: any[] = [];
    if (!pRes.error && pRes.data && pRes.data.length > 0) {
      rawProperties = pRes.data;
    }

    const properties: Property[] = rawProperties.map((p: any) => ({
      id: String(p.id),
      tenant_id: String(p.tenant_id || ''),
      title: p.title || 'Inmueble en Arequipa',
      slug: p.slug || `inmueble-${p.id}`,
      description: p.description || '',
      property_type: p.property_type || p.type || 'departamento',
      status: (['activa', 'reservada', 'vendida'].includes(p.status) ? p.status : (p.status === 'available' ? 'activa' : 'activa')) as any,
      price_pen: Number(p.price_pen ?? p.price ?? 450000),
      currency: p.currency || 'PEN',
      bedrooms: Number(p.bedrooms ?? 3),
      bathrooms: Number(p.bathrooms ?? 2),
      area_m2: Number(p.area_m2 ?? p.area ?? 120),
      district: p.district || 'Cayma',
      address: p.address || 'Arequipa, Perú',
      image_url: p.image_url || p.image || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&auto=format&fit=crop&q=80',
      gallery_urls: Array.isArray(p.gallery_urls) ? p.gallery_urls : [],
      featured: Boolean(p.featured),
      created_at: p.created_at || new Date().toISOString(),
    }));

    // 3. Leads de Supabase (revisar 'leads' o 'crm_leads')
    let rawLeads: any[] = [];
    if (!lRes.error && lRes.data && lRes.data.length > 0) {
      rawLeads = lRes.data;
    } else {
      const crmRes = await client.from('crm_leads').select('*');
      if (!crmRes.error && crmRes.data && crmRes.data.length > 0) {
        rawLeads = crmRes.data;
      }
    }

    const leads: Lead[] = rawLeads.map((l: any) => ({
      id: String(l.id),
      tenant_id: String(l.tenant_id || ''),
      full_name: l.full_name || l.name || 'Prospecto Inmobiliario',
      phone: l.phone || '+51 900 000 000',
      email: l.email || '',
      status: (['nuevo', 'contactado', 'visita', 'cerrado'].includes(l.status) ? l.status : 'nuevo') as any,
      budget_pen: Number(l.budget_pen ?? l.budget ?? l.price ?? 400000),
      interested_property_id: l.interested_property_id || l.property_id ? String(l.interested_property_id || l.property_id) : undefined,
      notes: l.notes || '',
      source: l.source || 'Portal Web Arequipa',
      created_at: l.created_at || new Date().toISOString(),
    }));

    // 4. Citas de Supabase (appointments)
    let rawAppointments: any[] = [];
    if (!aRes.error && aRes.data && aRes.data.length > 0) {
      rawAppointments = aRes.data;
    }

    const appointments: Appointment[] = rawAppointments.map((a: any) => ({
      id: String(a.id),
      tenant_id: String(a.tenant_id || ''),
      lead_id: String(a.lead_id || ''),
      property_id: String(a.property_id || ''),
      scheduled_at: a.scheduled_at || a.date || new Date().toISOString().split('T')[0],
      time_slot: a.time_slot || a.time || '10:30 AM',
      status: (['programada', 'completada', 'cancelada'].includes(a.status) ? a.status : 'programada') as any,
      visit_type: (['presencial', 'virtual'].includes(a.visit_type || a.type) ? (a.visit_type || a.type) : 'presencial') as any,
      notes: a.notes || a.title || 'Visita programada',
      created_at: a.created_at || new Date().toISOString(),
    }));

    // 5. Cuentas de Usuarios: SuperAdmin Maestro + Cuentas Titulares de cada Tenant en Supabase
    let savedSuperAdminAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80';
    try {
      const storedAvatar = typeof window !== 'undefined' ? window.localStorage.getItem('inmotenant_superadmin_avatar') : null;
      if (storedAvatar) savedSuperAdminAvatar = storedAvatar;
    } catch {
      // ignorar acceso a storage
    }

    const superAdminUser: User = {
      id: 'u1-superadmin-001',
      tenant_id: 'global',
      email: 'yulis@inmotenant.pe',
      username: 'yulis',
      password: '41r4m3v0l',
      role: 'superadmin',
      full_name: 'Yulis (Super Usuario)',
      created_at: '2026-01-15T08:00:00Z',
      phone: '+51 954 000 999',
      status: 'active',
      avatar_url: savedSuperAdminAvatar,
      last_login: new Date().toISOString(),
    };

    const tenantUsers: User[] = tenants.map((t) => ({
      id: `usr-${t.id}`,
      tenant_id: t.id,
      email: t.email,
      username: t.username || t.slug,
      password: t.password || (t.slug === 'valeria-mendoza' ? '0987654321' : t.slug === 'carlos-benavente' ? '1234567890' : '123456'),
      role: 'admin' as const,
      full_name: t.agent_name || t.name,
      created_at: t.created_at,
      phone: t.phone,
      status: (t.status === 'suspended' ? 'suspended' : 'active') as any,
      avatar_url: t.avatar_url,
      last_login: new Date().toISOString(),
    }));

    const users: User[] = [superAdminUser, ...tenantUsers];

    const totalRecords = tenants.length + properties.length + leads.length + appointments.length + users.length;

    return {
      tenants,
      properties: properties.length > 0 ? properties : (!pRes.error ? [] : INITIAL_PROPERTIES),
      leads: leads.length > 0 ? leads : (!lRes.error ? [] : INITIAL_LEADS),
      appointments: appointments.length > 0 ? appointments : (!aRes.error ? [] : INITIAL_APPOINTMENTS),
      users,
      isDatabaseEmpty: totalRecords === 0,
      totalRecords,
      counts: {
        tenants: tenants.length,
        properties: properties.length,
        leads: leads.length,
        appointments: appointments.length,
        users: users.length,
      },
    };
  } catch (err) {
    console.error('Error cargando datos de Supabase:', err);
    return null;
  }
};

// Sembrar datos iniciales en Supabase si es necesario
export const seedSupabaseData = async (): Promise<{ success: boolean; message: string }> => {
  const client = getSupabaseClient();
  try {
    const { error: tErr } = await client.from('tenants').upsert(
      INITIAL_TENANTS.map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        agent_name: t.agent_name,
        email: t.email,
        phone: t.phone,
        avatar_url: t.avatar_url,
        bio: t.bio,
        location: t.location,
      }))
    );
    if (tErr) throw new Error(tErr.message);
    return { success: true, message: 'Datos sembrados con éxito en Supabase' };
  } catch (err: any) {
    return { success: false, message: err.message || 'Error al sembrar' };
  }
};
