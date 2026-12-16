import React, { useState, useEffect, useRef } from 'react';
import { 
  INITIAL_TENANTS, 
  INITIAL_USERS,
  INITIAL_PROPERTIES, 
  INITIAL_LEADS, 
  INITIAL_APPOINTMENTS 
} from './data/mockData';
import { 
  Tenant, 
  User, 
  Property, 
  Lead, 
  Appointment, 
  LeadStatus, 
  AppointmentStatus,
  SubscriptionPayment,
  ManagedLocation
} from './types';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { PortfolioView } from './components/PortfolioView';
import { CrmCanvasView } from './components/CrmCanvasView';
import { CrmKanbanView } from './components/CrmKanbanView';
import { AgendaCalendarView } from './components/AgendaCalendarView';
import { PublicAgentLanding } from './components/PublicAgentLanding';
import { SuperAdminDashboardView } from './components/SuperAdminDashboardView';
import { VentasView } from './components/VentasView';
import { AnalisisView } from './components/AnalisisView';
import { LoginScreen } from './components/LoginScreen';
import { TenantBrandingModal } from './components/TenantBrandingModal';
import { LocationsManagerModal } from './components/LocationsManagerModal';
import { loadDataFromSupabase, getSupabaseClient } from './lib/supabase';
import { generateUUID } from './utils/uuid';
import { normalizePropertyPhotos } from './utils/imageProcessor';
import { normalizeManagedLocations } from './utils/locations';

export default function App() {
  const [tenants, setTenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [activeTenant, setActiveTenant] = useState<Tenant>(INITIAL_TENANTS[0]);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [properties, setProperties] = useState<Property[]>(INITIAL_PROPERTIES);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);

  // Navigation View
  const [currentView, setCurrentView] = useState<'dashboard' | 'ventas' | 'portafolio' | 'crm' | 'agenda' | 'analisis' | 'publico' | 'superadmin'>('dashboard');
  const [crmMode, setCrmMode] = useState<'kanban' | 'canvas'>('kanban');

  // Modal triggers
  const [isNewPropertyModalOpen, setIsNewPropertyModalOpen] = useState(false);
  const [isNewLeadModalOpen, setIsNewLeadModalOpen] = useState(false);
  const [isBrandingModalOpen, setIsBrandingModalOpen] = useState(false);
  const [isLocationsModalOpen, setIsLocationsModalOpen] = useState(false);
  const [scheduleLeadId, setScheduleLeadId] = useState<string | undefined>();
  const [schedulePropertyId, setSchedulePropertyId] = useState<string | undefined>();
  // Deep-link via hash: #catalogo-<tenantSlug> or #p-<tenantSlug>-<propertyId>
  const [highlightedPropertyId, setHighlightedPropertyId] = useState<string | null>(null);
  // Increments on hash/search changes so the deep-link effect re-runs when the URL changes.
  const [urlKey, setUrlKey] = useState(0);

  // Re-run deep-link processing when the URL hash/query changes (e.g. user clicks a catalog link).
  useEffect(() => {
    const onUrlChange = () => setUrlKey((k) => k + 1);
    window.addEventListener('hashchange', onUrlChange);
    window.addEventListener('popstate', onUrlChange);
    return () => {
      window.removeEventListener('hashchange', onUrlChange);
      window.removeEventListener('popstate', onUrlChange);
    };
  }, []);

  // Cargar datos exclusivamente desde las tablas de Supabase
  const fetchLiveSupabaseData = async (tenantId?: string) => {
    try {
      const liveData = await loadDataFromSupabase(tenantId);
      if (liveData) {
        if (liveData.tenants && liveData.tenants.length > 0) {
          setTenants(liveData.tenants);
          // Solo re-asignar activeTenant si el actual ya no existe en la lista cargada.
          // Esto evita sobrescribir el tenant del deep-link (p. ej. valeria-mendoza)
          // con el primero de la BD (p. ej. makrohouse) en cada refresh de Supabase.
          const currentStillExists = liveData.tenants.some((t) => t.id === activeTenant.id);
          if (!currentStillExists) {
            const found = liveData.tenants[0];
            if (found) setActiveTenant(found);
          }
        }

        if (liveData.properties) {
          setProperties(liveData.properties);
        }

        if (liveData.leads) {
          setLeads(liveData.leads);
        }

        if (liveData.appointments) {
          setAppointments(liveData.appointments);
        }

        if (liveData.users) {
          setUsers(liveData.users);
        }
      }
    } catch (err) {
      console.error('Error cargando tablas de Supabase:', err);
    }
  };

  // Deep-link: #catalogo-<slug> opens the public catalog of that tenant;
  // #p-<slug>-<propertyId> opens the catalog and highlights that property.
  // Supports both bare hashes (legacy links) and ?tienda=slug query params.
  // Re-runs whenever tenants load or the URL hash/query changes (urlKey),
  // so switching between catalog links works. Skips if the same URL was
  // already processed. Cleans the URL after processing so a plain refresh
  // doesn't re-enter the catalog.
  const lastProcessedUrlRef = useRef('');
  useEffect(() => {
    if (typeof window === 'undefined' || tenants.length === 0) return;
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(window.location.search);
    const querySlug = params.get('tienda') || params.get('catalogo') || params.get('store');
    const queryProp = params.get('prop');
    let slug: string | null = null;
    let propertyId: string | null = null;
    if (hash.startsWith('catalogo-')) {
      slug = hash.slice('catalogo-'.length).trim() || null;
    } else if (hash.startsWith('p-')) {
      const rest = hash.slice(2);
      propertyId = rest;
      const foundByPrefix = tenants.find((t) => rest === t.slug || rest.startsWith(`${t.slug}-`));
      if (foundByPrefix) {
        slug = foundByPrefix.slug;
        propertyId = rest.slice(foundByPrefix.slug.length + 1) || null;
      }
    } else if (querySlug) {
      slug = querySlug;
      if (queryProp) propertyId = queryProp;
    }
    const currentUrl = window.location.hash + window.location.search;
    if (!slug) {
      lastProcessedUrlRef.current = currentUrl;
      return;
    }
    if (lastProcessedUrlRef.current === currentUrl) return;
    const tenant = tenants.find((t) => t.slug === slug || t.id === slug);
    if (!tenant) return; // tenants may still be mock data; wait until Supabase tenants load
    lastProcessedUrlRef.current = currentUrl;
    setActiveTenant(tenant);
    setHighlightedPropertyId(propertyId);
    setCurrentView('publico');
    // Clean the URL so a later refresh doesn't re-enter the catalog.
    window.history.replaceState(null, '', window.location.pathname);
  }, [tenants, urlKey]);

  // Cargar datos de Supabase y mantener suscripción en tiempo real
  // Polling cada 5 segundos + canal postgres_changes para sincronización continua.
  useEffect(() => {
    fetchLiveSupabaseData(activeTenant.id);

    const client = getSupabaseClient();
    const channel = client.channel('public-db-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        fetchLiveSupabaseData(activeTenant.id);
      })
      .subscribe();

    // Polling periódico: actualizar datos desde Supabase cada 5 segundos
    const pollInterval = setInterval(() => {
      fetchLiveSupabaseData(activeTenant.id);
    }, 5000);

    return () => {
      client.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [activeTenant.id]);

  // CRUD Propiedades con persistencia en Supabase
  const handleAddProperty = async (newProp: Omit<Property, 'id' | 'created_at'>) => {
    const newId = generateUUID();
    const cleanSlug = (newProp.slug || newProp.title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `prop-${Date.now()}`;

    const fallbackImage = 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80';
    const normalizedGallery = normalizePropertyPhotos(newProp.image_url, newProp.gallery_urls);
    const finalGallery = normalizedGallery.length > 0 ? normalizedGallery : [fallbackImage];

    const propRecord = {
      id: newId,
      tenant_id: newProp.tenant_id || activeTenant.id,
      title: newProp.title.trim(),
      slug: cleanSlug,
      description: newProp.description || '',
      property_type: newProp.property_type || 'departamento',
      status: (['activa', 'reservada', 'vendida'].includes(newProp.status) ? newProp.status : 'activa'),
      price: Number(newProp.price_pen) || 0,
      price_pen: Number(newProp.price_pen) || 0,
      currency: newProp.currency || 'PEN',
      bedrooms: Number(newProp.bedrooms) || 0,
      bathrooms: Number(newProp.bathrooms) || 0,
      area_m2: Number(newProp.area_m2) || 0,
      district: newProp.district || 'Cayma',
      address: newProp.address || '',
      image_url: finalGallery[0],
      gallery_urls: finalGallery,
      featured: Boolean(newProp.featured),
      created_at: new Date().toISOString(),
    };

    const prop: Property = {
      id: propRecord.id,
      tenant_id: propRecord.tenant_id,
      title: propRecord.title,
      slug: propRecord.slug,
      description: propRecord.description,
      property_type: propRecord.property_type as any,
      status: propRecord.status as any,
      price_pen: propRecord.price_pen,
      currency: propRecord.currency,
      bedrooms: propRecord.bedrooms,
      bathrooms: propRecord.bathrooms,
      area_m2: propRecord.area_m2,
      district: propRecord.district,
      address: propRecord.address,
      image_url: propRecord.image_url,
      gallery_urls: propRecord.gallery_urls,
      featured: propRecord.featured,
      created_at: propRecord.created_at,
      parking_spots: newProp.parking_spots,
      floor: newProp.floor,
      maintenance_pen: newProp.maintenance_pen,
      operation_type: newProp.operation_type,
      amenities: newProp.amenities,
    };

    // Actualización inmediata en estado local
    setProperties((prev) => [prop, ...prev]);

    const client = getSupabaseClient();
    if (client) {
      try {
        const { error } = await client.from('properties').insert([propRecord]);
        if (error) {
          console.warn('Inserción en Supabase:', error.message);
          if (error.code === '23505' || error.message?.includes('slug')) {
            const retrySlug = `${cleanSlug}-${Date.now().toString().slice(-4)}`;
            propRecord.slug = retrySlug;
            prop.slug = retrySlug;
            await client.from('properties').insert([propRecord]);
          }
        }
      } catch (e) {
        console.error('Excepción al crear propiedad:', e);
      }
    }
  };

  const handleUpdateProperty = async (id: string, updates: Partial<Property>) => {
    const cleanUpdates: Partial<Property> = { ...updates };
    if (updates.image_url !== undefined || updates.gallery_urls !== undefined) {
      const normalized = normalizePropertyPhotos(updates.image_url, updates.gallery_urls);
      if (normalized.length > 0) {
        cleanUpdates.image_url = normalized[0];
        cleanUpdates.gallery_urls = normalized;
      }
    }

    setProperties((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...cleanUpdates } : p))
    );

    const client = getSupabaseClient();
    if (client) {
      try {
        const updatePayload: any = { ...cleanUpdates };
        if (cleanUpdates.price_pen !== undefined) {
          updatePayload.price = cleanUpdates.price_pen;
        }
        await client.from('properties').update(updatePayload).eq('id', id);
      } catch (e) {
        console.error('Error al actualizar propiedad en Supabase:', e);
      }
    }
  };

  const handleDeleteProperty = async (id: string) => {
    setProperties((prev) => prev.filter((p) => p.id !== id));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('properties').delete().eq('id', id);
      } catch (e) {
        console.error('Error al eliminar propiedad en Supabase:', e);
      }
    }
  };

  // CRM Leads con persistencia tolerante (leads o crm_leads) con UUID
  const handleAddLead = async (newLead: Omit<Lead, 'id' | 'created_at'>) => {
    const newId = generateUUID();
    const lead: Lead = {
      ...newLead,
      id: newId,
      created_at: new Date().toISOString(),
    };
    setLeads((prev) => [lead, ...prev]);

    const client = getSupabaseClient();
    if (client) {
      try {
        const leadPayload = {
          id: newId,
          tenant_id: newLead.tenant_id || activeTenant.id,
          name: newLead.full_name,
          full_name: newLead.full_name,
          phone: newLead.phone,
          email: newLead.email,
          status: newLead.status || 'nuevo',
          budget_pen: Number(newLead.budget_pen) || 0,
          interested_property_id: newLead.interested_property_id || null,
          notes: newLead.notes || '',
          source: newLead.source || 'CRM',
          created_at: lead.created_at,
        };
        const res1 = await client.from('leads').insert([leadPayload]);
        if (res1.error) {
          await client.from('crm_leads').insert([leadPayload]);
        }
      } catch (e) {
        console.error('Error al crear lead:', e);
      }
    }
  };

  const handleUpdateLeadStatus = async (id: string, status: LeadStatus) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status } : l))
    );

    const client = getSupabaseClient();
    if (client) {
      try {
        const res1 = await client.from('leads').update({ status }).eq('id', id);
        if (res1.error) {
          await client.from('crm_leads').update({ status }).eq('id', id);
        }
      } catch (e) {
        console.error('Error al actualizar estado de lead:', e);
      }
    }
  };

  const handleUpdateLead = async (id: string, updates: Partial<Lead>) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...updates } : l))
    );

    const client = getSupabaseClient();
    if (client) {
      try {
        const updatesWithAlias: any = { ...updates };
        if (updates.full_name) {
          updatesWithAlias.name = updates.full_name;
        }
        const res1 = await client.from('leads').update(updatesWithAlias).eq('id', id);
        if (res1.error) {
          await client.from('crm_leads').update(updatesWithAlias).eq('id', id);
        }
      } catch (e) {
        console.error('Error al actualizar datos de lead:', e);
      }
    }
  };

  const handleDeleteLead = async (id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));

    const client = getSupabaseClient();
    if (client) {
      try {
        const res1 = await client.from('leads').delete().eq('id', id);
        if (res1.error) {
          await client.from('crm_leads').delete().eq('id', id);
        }
      } catch (e) {
        console.error('Error al eliminar lead:', e);
      }
    }
  };

  // Agenda Citas con persistencia en Supabase (appointments) con UUID
  const handleAddAppointment = async (newApp: Omit<Appointment, 'id' | 'created_at'>) => {
    const newId = generateUUID();
    const appointment: Appointment = {
      ...newApp,
      id: newId,
      created_at: new Date().toISOString(),
    };
    setAppointments((prev) => [appointment, ...prev]);

    if (newApp.lead_id) {
      handleUpdateLeadStatus(newApp.lead_id, 'visita');
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        const appPayload = {
          id: newId,
          tenant_id: newApp.tenant_id || activeTenant.id,
          lead_id: newApp.lead_id,
          property_id: newApp.property_id,
          title: `Visita ${newApp.visit_type || 'presencial'}`,
          scheduled_at: newApp.scheduled_at,
          time_slot: newApp.time_slot,
          visit_type: newApp.visit_type || 'presencial',
          type: newApp.visit_type || 'presencial',
          status: newApp.status || 'programada',
          notes: newApp.notes || '',
          created_at: appointment.created_at,
        };
        await client.from('appointments').insert([appPayload]);
      } catch (e) {
        console.error('Error al insertar cita en Supabase:', e);
      }
    }
  };

  const handleUpdateAppointmentStatus = async (id: string, status: AppointmentStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('appointments').update({ status }).eq('id', id);
      } catch (e) {
        console.error('Error al actualizar estado de cita:', e);
      }
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    setAppointments((prev) => prev.filter((a) => a.id !== id));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('appointments').delete().eq('id', id);
      } catch (e) {
        console.error('Error al eliminar cita:', e);
      }
    }
  };

  // Agendamiento de visitas desde la pestaña "Ventas" (con creación o vinculación de Lead)
  const handleScheduleVisitFromVentas = async (data: {
    property_id: string;
    client_name: string;
    client_phone: string;
    client_email?: string;
    date: string;
    time_slot: string;
    visit_type: 'presencial' | 'virtual';
    notes?: string;
  }) => {
    // 1. Buscar si ya existe el lead con este número o crearlo
    const existingLead = leads.find(
      (l) => l.tenant_id === activeTenant.id && l.phone.replace(/\D/g, '') === data.client_phone.replace(/\D/g, '')
    );
    let leadId = existingLead?.id;

    if (!leadId) {
      const newLeadId = generateUUID();
      const propInterest = properties.find((p) => p.id === data.property_id);
      const newLead: Lead = {
        id: newLeadId,
        tenant_id: activeTenant.id,
        full_name: data.client_name,
        phone: data.client_phone,
        email: data.client_email || `${data.client_name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@gmail.com`,
        status: 'visita',
        budget_pen: propInterest?.price_pen || 500000,
        interested_property_id: data.property_id,
        notes: data.notes ? `Agendado desde Ventas: ${data.notes}` : `Reserva de visita para ${propInterest?.title || 'inmueble'}`,
        source: 'Pestaña Ventas',
        created_at: new Date().toISOString(),
      };
      await handleAddLead(newLead);
      leadId = newLeadId;
    } else {
      await handleUpdateLeadStatus(leadId, 'visita');
    }

    // 2. Registrar la cita formalmente
    await handleAddAppointment({
      tenant_id: activeTenant.id,
      lead_id: leadId,
      property_id: data.property_id,
      scheduled_at: data.date,
      time_slot: data.time_slot,
      status: 'programada',
      visit_type: data.visit_type,
      notes: data.notes || `Visita coordinada por canal de ventas (${data.client_name} - ${data.client_phone})`,
    });
  };

  // CRUD Cuentas de Inquilinos (1 Tenant = 1 Usuario Titular Único)
  const handleCreateTenantAccount = async (newTenantData: Omit<Tenant, 'id' | 'created_at'>) => {
    const newTenantId = generateUUID();
    const newUserId = generateUUID();
    const now = new Date().toISOString();

    const cleanUsername = (newTenantData.username || newTenantData.slug || newTenantData.agent_name || 'usuario')
      .toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanPassword = newTenantData.password || '123456';

    const initialLocations = normalizeManagedLocations(
      newTenantData.managed_locations,
      newTenantData.location || 'Arequipa, Perú'
    );

    const newTenant: Tenant = {
      ...newTenantData,
      id: newTenantId,
      username: cleanUsername,
      password: cleanPassword,
      plan: 'standard',
      subscription_price_pen: 99,
      properties_limit: 50,
      managed_locations: initialLocations,
      created_at: now,
    };

    const newTitularUser: User = {
      id: newUserId,
      tenant_id: newTenantId,
      email: newTenantData.email,
      username: cleanUsername,
      password: cleanPassword,
      role: 'admin',
      full_name: newTenantData.agent_name || newTenantData.name,
      phone: newTenantData.phone,
      avatar_url: newTenantData.avatar_url,
      status: newTenantData.status === 'suspended' ? 'suspended' : 'active',
      created_at: now,
      last_login: now,
    };

    setTenants((prev) => [...prev, newTenant]);
    setUsers((prev) => [...prev, newTitularUser]);

    const client = getSupabaseClient();
    if (client) {
      try {
        const metadataObj = {
          username: cleanUsername,
          password: cleanPassword,
          plan: 'standard',
          status: newTenant.status || 'active',
          properties_limit: 50,
          brand_logo_url: newTenant.brand_logo_url || '',
          cover_image_url: newTenant.cover_image_url || '',
          managed_locations: initialLocations,
          subscription_price_pen: 99,
          subscription_status: newTenant.subscription_status || 'al_dia',
          subscription_cycle: newTenant.subscription_cycle || 'mensual',
          subscription_start: newTenant.subscription_start || now.split('T')[0],
          subscription_end: newTenant.subscription_end || '',
          next_billing_date: newTenant.next_billing_date || '',
          last_payment_date: newTenant.last_payment_date || now.split('T')[0],
          payment_history: newTenant.payment_history || [],
        };

        const { error } = await client.from('tenants').insert([{
          id: newTenant.id,
          name: newTenant.name,
          slug: newTenant.slug,
          agent_name: newTenant.agent_name,
          email: newTenant.email,
          phone: newTenant.phone,
          avatar_url: newTenant.avatar_url,
          bio: newTenant.bio || '',
          location: newTenant.location || 'Arequipa, Perú',
          logo_url: JSON.stringify(metadataObj),
          created_at: newTenant.created_at,
        }]);

        if (error) {
          console.error('Error insertando tenant en Supabase:', error.message);
        }
      } catch (e) {
        console.error('Error al insertar tenant en Supabase:', e);
      }
    }
  };

  const handleUpdateTenantAccount = async (id: string, updates: Partial<Tenant>) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
    if (activeTenant.id === id) {
      setActiveTenant((prev) => ({ ...prev, ...updates }));
    }

    // Mantener sincronizado al usuario titular 1:1 correspondiente
    setUsers((prev) =>
      prev.map((u) => {
        if (u.tenant_id !== id) return u;
        return {
          ...u,
          ...(updates.email ? { email: updates.email } : {}),
          ...(updates.agent_name ? { full_name: updates.agent_name } : {}),
          ...(updates.username ? { username: updates.username } : {}),
          ...(updates.password ? { password: updates.password } : {}),
          ...(updates.phone ? { phone: updates.phone } : {}),
          ...(updates.avatar_url ? { avatar_url: updates.avatar_url } : {}),
          ...(updates.status ? { status: updates.status === 'suspended' ? 'suspended' : 'active' } : {}),
        };
      })
    );

    const client = getSupabaseClient();
    if (client) {
      try {
        const targetTenant = tenants.find((t) => t.id === id);
        const merged = { ...targetTenant, ...updates };

        const metadataObj = {
          username: merged.username || merged.slug,
          password: merged.password || '123456',
          plan: 'standard',
          status: merged.status || 'active',
          properties_limit: merged.properties_limit || 50,
          brand_logo_url: merged.brand_logo_url || '',
          cover_image_url: merged.cover_image_url || '',
          managed_locations: normalizeManagedLocations(
            merged.managed_locations,
            merged.location || 'Arequipa, Perú'
          ),
          subscription_price_pen: 99,
          subscription_status: merged.subscription_status || 'al_dia',
          subscription_cycle: merged.subscription_cycle || 'mensual',
          subscription_start: merged.subscription_start || '2026-01-01',
          subscription_end: merged.subscription_end || '',
          next_billing_date: merged.next_billing_date || '',
          last_payment_date: merged.last_payment_date || '',
          payment_history: merged.payment_history || [],
        };

        const dbUpdates: any = {
          logo_url: JSON.stringify(metadataObj),
        };
        if (updates.name) dbUpdates.name = updates.name;
        if (updates.slug) dbUpdates.slug = updates.slug;
        if (updates.agent_name) dbUpdates.agent_name = updates.agent_name;
        if (updates.email) dbUpdates.email = updates.email;
        if (updates.phone) dbUpdates.phone = updates.phone;
        if (updates.avatar_url !== undefined) dbUpdates.avatar_url = updates.avatar_url;
        if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
        if (updates.location !== undefined) dbUpdates.location = updates.location;

        const { error } = await client.from('tenants').update(dbUpdates).eq('id', id);
        if (error) {
          console.error('Error actualizando tenant en Supabase:', error.message);
        }
      } catch (e) {
        console.error('Error al actualizar tenant en Supabase:', e);
      }
    }
  };

  // Guardar ciudades y distritos del tenant y sincronizar renombramientos con propiedades
  const handleSaveTenantLocations = async (
    tenantId: string,
    locations: ManagedLocation[],
    options?: {
      primaryCity?: string;
      renamedDistricts?: Array<{ from: string; to: string }>;
    }
  ) => {
    const normalizedLocations = normalizeManagedLocations(locations, options?.primaryCity);
    const targetTenant = tenants.find((t) => t.id === tenantId);
    const nextPrimaryCity =
      options?.primaryCity?.trim() ||
      targetTenant?.location ||
      normalizedLocations[0]?.city ||
      'Arequipa, Perú';

    await handleUpdateTenantAccount(tenantId, {
      managed_locations: normalizedLocations,
      location: nextPrimaryCity,
    });

    const renames = options?.renamedDistricts?.filter((r) => r.from && r.to && r.from !== r.to) || [];
    if (renames.length > 0) {
      const renameMap = new Map<string, string>();
      renames.forEach((r) => renameMap.set(r.from, r.to));

      setProperties((prev) =>
        prev.map((p) => {
          if (p.tenant_id !== tenantId) return p;
          const nextDistrict = renameMap.get(p.district);
          return nextDistrict ? { ...p, district: nextDistrict } : p;
        })
      );

      const client = getSupabaseClient();
      if (client) {
        for (const r of renames) {
          try {
            await client
              .from('properties')
              .update({ district: r.to })
              .eq('tenant_id', tenantId)
              .eq('district', r.from);
          } catch (err) {
            console.error('Error actualizando distrito en propiedades:', err);
          }
        }
      }
    }
  };

  // Actualizar avatar del Super Usuario (solo imagen de perfil, nunca credenciales)
  const handleUpdateSuperAdminAvatar = (avatarUrl: string) => {
    try {
      if (typeof window !== 'undefined') {
        if (avatarUrl) {
          window.localStorage.setItem('inmotenant_superadmin_avatar', avatarUrl);
        } else {
          window.localStorage.removeItem('inmotenant_superadmin_avatar');
        }
      }
    } catch {
      // ignorar errores de storage
    }

    setUsers((prev) =>
      prev.map((u) => (u.role === 'superadmin' ? { ...u, avatar_url: avatarUrl } : u))
    );
    setCurrentUser((prev) =>
      prev && prev.role === 'superadmin' ? { ...prev, avatar_url: avatarUrl } : prev
    );
  };

  const handleDeleteTenantAccount = async (id: string) => {
    setTenants((prev) => prev.filter((t) => t.id !== id));
    setUsers((prev) => prev.filter((u) => u.tenant_id !== id));
    setProperties((prev) => prev.filter((p) => p.tenant_id !== id));
    setLeads((prev) => prev.filter((l) => l.tenant_id !== id));
    setAppointments((prev) => prev.filter((a) => a.tenant_id !== id));

    if (activeTenant.id === id) {
      const remaining = tenants.filter((t) => t.id !== id);
      if (remaining.length > 0) setActiveTenant(remaining[0]);
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('appointments').delete().eq('tenant_id', id);
        await client.from('leads').delete().eq('tenant_id', id);
        await client.from('crm_leads').delete().eq('tenant_id', id);
        await client.from('properties').delete().eq('tenant_id', id);
        await client.from('tenants').delete().eq('id', id);
      } catch (e) {
        console.error('Error al eliminar tenant en Supabase:', e);
      }
    }
  };

  // Gestión de Periodos de Pago y Suscripciones (SuperAdmin)
  const handleUpdateTenantSubscription = async (
    tenantId: string, 
    subscriptionData: Partial<Tenant>, 
    newPayment?: SubscriptionPayment
  ) => {
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id !== tenantId) return t;
        const updatedHistory = newPayment 
          ? [newPayment, ...(t.payment_history || [])]
          : t.payment_history;
        return {
          ...t,
          ...subscriptionData,
          payment_history: updatedHistory,
        };
      })
    );

    if (activeTenant.id === tenantId) {
      setActiveTenant((prev) => ({
        ...prev,
        ...subscriptionData,
        payment_history: newPayment 
          ? [newPayment, ...(prev.payment_history || [])]
          : prev.payment_history,
      }));
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        const targetTenant = tenants.find((t) => t.id === tenantId);
        const merged = { ...targetTenant, ...subscriptionData };
        const updatedHistory = newPayment 
          ? [newPayment, ...(targetTenant?.payment_history || [])]
          : (targetTenant?.payment_history || []);

        const metadataObj = {
          username: merged.username || merged.slug,
          password: merged.password || '123456',
          plan: 'standard',
          status: subscriptionData.status || merged.status || 'active',
          properties_limit: merged.properties_limit || 50,
          brand_logo_url: merged.brand_logo_url || '',
          cover_image_url: merged.cover_image_url || '',
          managed_locations: normalizeManagedLocations(
            merged.managed_locations,
            merged.location || 'Arequipa, Perú'
          ),
          subscription_price_pen: 99,
          subscription_status: subscriptionData.subscription_status || merged.subscription_status || 'al_dia',
          subscription_cycle: subscriptionData.subscription_cycle || merged.subscription_cycle || 'mensual',
          subscription_start: subscriptionData.subscription_start || merged.subscription_start || '2026-01-01',
          subscription_end: subscriptionData.subscription_end || merged.subscription_end || '',
          next_billing_date: subscriptionData.next_billing_date || merged.next_billing_date || '',
          last_payment_date: subscriptionData.last_payment_date || merged.last_payment_date || '',
          payment_history: updatedHistory,
        };

        const { error } = await client.from('tenants').update({
          logo_url: JSON.stringify(metadataObj),
        }).eq('id', tenantId);

        if (error) {
          console.error('Error actualizando suscripción en Supabase:', error.message);
        }
      } catch (e) {
        console.error('Error al actualizar suscripción en Supabase:', e);
      }
    }
  };

  // Agendar cita directa desde CRM
  const handleStartScheduleFromLead = (leadId: string, propertyId?: string) => {
    setScheduleLeadId(leadId);
    setSchedulePropertyId(propertyId);
    setCurrentView('agenda');
  };

  // Captura de lead desde la web pública con UUID
  const handlePublicLeadSubmit = async (leadData: {
    tenant_id: string;
    full_name: string;
    phone: string;
    email: string;
    budget_pen: number;
    interested_property_id?: string;
    notes: string;
    source: string;
  }) => {
    const newId = generateUUID();
    const lead: Lead = {
      id: newId,
      tenant_id: leadData.tenant_id,
      full_name: leadData.full_name,
      phone: leadData.phone,
      email: leadData.email,
      status: 'nuevo',
      budget_pen: leadData.budget_pen,
      interested_property_id: leadData.interested_property_id,
      notes: leadData.notes,
      source: leadData.source,
      created_at: new Date().toISOString(),
    };
    setLeads((prev) => [lead, ...prev]);

    const client = getSupabaseClient();
    if (client) {
      try {
        const leadPayload = {
          id: newId,
          tenant_id: leadData.tenant_id,
          name: leadData.full_name,
          full_name: leadData.full_name,
          phone: leadData.phone,
          email: leadData.email,
          status: 'nuevo',
          budget_pen: Number(leadData.budget_pen) || 0,
          interested_property_id: leadData.interested_property_id || null,
          notes: leadData.notes || '',
          source: leadData.source,
          created_at: lead.created_at,
        };
        const res1 = await client.from('leads').insert([leadPayload]);
        if (res1.error) {
          await client.from('crm_leads').insert([leadPayload]);
        }
      } catch (e) {
        console.error('Error al registrar lead desde web pública:', e);
      }
    }
  };

  const handleLoginSuccess = (user: User, associatedTenant?: Tenant) => {
    setCurrentUser(user);
    if (associatedTenant) {
      setActiveTenant(associatedTenant);
    }
    if (user.role === 'superadmin') {
      setCurrentView('superadmin');
    } else {
      setCurrentView('dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('dashboard');
  };

  // Vista pública de aterrizaje del agente
  if (currentView === 'publico') {
    return (
      <PublicAgentLanding
        tenant={activeTenant}
        properties={properties}
        tenants={tenants}
        onSelectTenant={setActiveTenant}
        highlightedPropertyId={highlightedPropertyId}
        onBackToDashboard={() => {
          if (!currentUser) {
            setCurrentView('dashboard');
          } else {
            setCurrentView(currentUser.role === 'superadmin' ? 'superadmin' : 'dashboard');
          }
        }}
        onPublicLeadSubmit={handlePublicLeadSubmit}
      />
    );
  }

  // Pantalla de Inicio con Formulario de Acceso si no hay usuario autenticado
  if (!currentUser) {
    return (
      <LoginScreen
        users={users}
        tenants={tenants}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // PROTECCIÓN Y AISLAMIENTO TOTAL:
  // Si el usuario es SuperAdmin, se renderiza EXCLUSIVAMENTE
  // la Consola Maestra de SuperAdmin. Jamás se cruza con las cuentas de los tenants.
  if (currentUser.role === 'superadmin') {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
          <SuperAdminDashboardView
            tenants={tenants}
            users={users}
            properties={properties}
            leads={leads}
            appointments={appointments}
            activeTenant={activeTenant}
            currentUser={currentUser}
            onLogout={handleLogout}
            onCreateTenantAccount={handleCreateTenantAccount}
            onUpdateTenantAccount={handleUpdateTenantAccount}
            onDeleteTenantAccount={handleDeleteTenantAccount}
            onUpdateTenantSubscription={handleUpdateTenantSubscription}
            onUpdateSuperAdminAvatar={handleUpdateSuperAdminAvatar}
            onSaveTenantLocations={handleSaveTenantLocations}
          />
        </main>

        <footer className="glass-presidential text-white py-6 px-4 text-center text-xs border-t border-white/10 mt-auto">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="font-semibold text-slate-200">
              <strong className="text-[#FFCD00]">Creativa Bienes Raices</strong> · Consola Master de Super Usuario
            </span>
            <div className="flex items-center gap-4 text-slate-300">
              <span>Arequipa, Perú</span>
              <span>·</span>
              <span className="font-mono text-[#FFCD00] font-bold">PostgreSQL Multi-Tenant RLS</span>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // Si un usuario regular intenta ver la consola superadmin, se redirige inmediatamente a su dashboard
  const effectiveView = currentView === 'superadmin' ? 'dashboard' : currentView;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col overflow-x-hidden pb-14 lg:pb-0">
      {/* Top Bar para Inmobiliarias y Agentes (Aislamiento total: 1 usuario por cuenta, sin alternar) */}
      <Navbar
        currentView={effectiveView}
        onSelectView={setCurrentView}
        activeTenant={activeTenant}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenNewPropertyModal={() => {
          setCurrentView('portafolio');
          setIsNewPropertyModalOpen(true);
        }}
        onOpenBrandingModal={() => setIsBrandingModalOpen(true)}
        onOpenLocationsModal={() => setIsLocationsModalOpen(true)}
      />

      {/* Modal para subir Logo, Avatar y Portada desde PC o Móvil */}
      <TenantBrandingModal
        isOpen={isBrandingModalOpen}
        onClose={() => setIsBrandingModalOpen(false)}
        tenant={activeTenant}
        onSave={handleUpdateTenantAccount}
      />

      {/* Modal para agregar, modificar y eliminar Ubicaciones (Ciudades y Distritos) */}
      <LocationsManagerModal
        isOpen={isLocationsModalOpen}
        onClose={() => setIsLocationsModalOpen(false)}
        tenant={activeTenant}
        properties={properties}
        onSave={handleSaveTenantLocations}
      />

      {/* Main Content Area para Inmobiliarias y Agentes */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7">
        {effectiveView === 'dashboard' && (
          <DashboardView
            tenant={activeTenant}
            properties={properties}
            leads={leads}
            appointments={appointments}
            onNavigate={setCurrentView}
            onOpenNewPropertyModal={() => {
              setCurrentView('portafolio');
              setIsNewPropertyModalOpen(true);
            }}
            onOpenNewLeadModal={() => {
              setCurrentView('crm');
              setIsNewLeadModalOpen(true);
            }}
            onOpenBrandingModal={() => setIsBrandingModalOpen(true)}
            onOpenLocationsModal={() => setIsLocationsModalOpen(true)}
          />
        )}

        {effectiveView === 'ventas' && (
          <VentasView
            tenant={activeTenant}
            properties={properties}
            onScheduleVisit={handleScheduleVisitFromVentas}
            onNavigateToPublic={() => setCurrentView('publico')}
          />
        )}

        {effectiveView === 'portafolio' && (
          <PortfolioView
            tenant={activeTenant}
            properties={properties}
            onAddProperty={handleAddProperty}
            onUpdateProperty={handleUpdateProperty}
            onDeleteProperty={handleDeleteProperty}
            onNavigateToPublic={() => setCurrentView('publico')}
            isNewModalOpen={isNewPropertyModalOpen}
            setIsNewModalOpen={setIsNewPropertyModalOpen}
            onOpenLocationsModal={() => setIsLocationsModalOpen(true)}
          />
        )}

        {effectiveView === 'crm' && (
          crmMode === 'kanban' ? (
            <CrmKanbanView
              tenant={activeTenant}
              leads={leads}
              properties={properties}
              onAddLead={handleAddLead}
              onUpdateLeadStatus={handleUpdateLeadStatus}
              onUpdateLead={handleUpdateLead}
              onDeleteLead={handleDeleteLead}
              onScheduleAppointment={handleStartScheduleFromLead}
              isNewLeadModalOpen={isNewLeadModalOpen}
              setIsNewLeadModalOpen={setIsNewLeadModalOpen}
              onSwitchToCanvas={() => setCrmMode('canvas')}
            />
          ) : (
            <CrmCanvasView
              tenant={activeTenant}
              leads={leads}
              properties={properties}
              onAddLead={handleAddLead}
              onUpdateLeadStatus={handleUpdateLeadStatus}
              onUpdateLead={handleUpdateLead}
              onDeleteLead={handleDeleteLead}
              onScheduleAppointment={handleStartScheduleFromLead}
              isNewLeadModalOpen={isNewLeadModalOpen}
              setIsNewLeadModalOpen={setIsNewLeadModalOpen}
              onSwitchToKanban={() => setCrmMode('kanban')}
            />
          )
        )}

        {effectiveView === 'agenda' && (
          <AgendaCalendarView
            tenant={activeTenant}
            appointments={appointments}
            leads={leads}
            properties={properties}
            onAddAppointment={handleAddAppointment}
            onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
            onDeleteAppointment={handleDeleteAppointment}
            preselectedLeadId={scheduleLeadId}
            preselectedPropertyId={schedulePropertyId}
          />
        )}

        {effectiveView === 'analisis' && (
          <AnalisisView
            mode="tenant"
            tenant={activeTenant}
            properties={properties}
            leads={leads}
            appointments={appointments}
          />
        )}
      </main>

      {/* Footer del Backoffice en Glass Presidential */}
      <footer className="glass-presidential text-white py-5 px-4 text-center text-xs border-t border-white/10 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <span className="font-semibold text-slate-200 truncate max-w-full">
            <strong className="text-[#FFCD00]">{activeTenant.name}</strong> · Creativa Bienes Raices
          </span>
          <div className="flex flex-wrap items-center justify-center gap-3 text-slate-300">
            <span>{activeTenant.location || 'Arequipa, Perú'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#FFCD00] font-bold">PEN (S/.)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
