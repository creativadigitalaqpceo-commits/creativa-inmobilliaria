import React, { useState } from 'react';
import { Tenant, Property, Lead, Appointment } from '../types';
import { formatPEN, formatWhatsAppLink } from '../utils/formatters';
import { 
  Building2, 
  Users, 
  CalendarClock, 
  TrendingUp, 
  MapPin, 
  ExternalLink, 
  MessageCircle, 
  Plus, 
  ArrowRight, 
  Clock, 
  Copy, 
  Check, 
  GitBranch, 
  Sparkles, 
  ShieldCheck, 
  CheckCircle2, 
  Calendar,
  ChevronRight,
  Camera
} from 'lucide-react';

interface DashboardViewProps {
  tenant: Tenant;
  properties: Property[];
  leads: Lead[];
  appointments: Appointment[];
  onNavigate: (view: 'dashboard' | 'ventas' | 'portafolio' | 'crm' | 'agenda' | 'analisis' | 'publico' | 'superadmin') => void;
  onOpenNewPropertyModal: () => void;
  onOpenNewLeadModal: () => void;
  onOpenBrandingModal?: () => void;
  onOpenLocationsModal?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  tenant,
  properties,
  leads,
  appointments,
  onNavigate,
  onOpenNewPropertyModal,
  onOpenNewLeadModal,
  onOpenBrandingModal,
  onOpenLocationsModal,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const tenantProperties = properties.filter((p) => p.tenant_id === tenant.id);
  const displayProperties = tenantProperties;
  const activeProperties = displayProperties.filter((p) => p.status === 'activa');
  
  const tenantLeads = leads.filter((l) => l.tenant_id === tenant.id);
  const displayLeads = tenantLeads;
  const newLeads = displayLeads.filter((l) => l.status === 'nuevo');
  
  const todayIso = new Date().toISOString().split('T')[0];
  const tenantAppointments = appointments.filter((a) => a.tenant_id === tenant.id);
  const appointmentsToUse = tenantAppointments;
  const todayAppointments = appointmentsToUse.filter((a) => 
    (a.scheduled_at === todayIso || a.scheduled_at?.startsWith(todayIso) || a.scheduled_at === '2026-03-28') && a.status === 'programada'
  );
  const displayAppointments = todayAppointments.length > 0 
    ? todayAppointments 
    : appointmentsToUse.filter((a) => a.status === 'programada').slice(0, 4);

  const portfolioTotalPEN = activeProperties.reduce((acc, p) => acc + (p.price_pen || 0), 0);

  // Arequipa District Distribution
  const districtCounts: Record<string, number> = {};
  displayProperties.forEach((p) => {
    districtCounts[p.district] = (districtCounts[p.district] || 0) + 1;
  });

  const publicPortfolioUrl = `miapp.com/p/${tenant.slug}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`https://${publicPortfolioUrl}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Hero Executive Banner: Azul Presidente + Amarillo CAT + Glass */}
      <div className="relative overflow-hidden rounded-3xl glass-presidential text-white p-5 sm:p-9 shadow-2xl border border-white/20">
        {tenant.cover_image_url && (
          <>
            <img
              src={tenant.cover_image_url}
              alt={`Portada ${tenant.name}`}
              className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A192F]/90 via-[#0A192F]/75 to-[#0A192F]/85 pointer-events-none" />
          </>
        )}
        {/* Subtle background glow with Amarillo CAT and deep blue */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-[#FFCD00]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-10 w-72 h-72 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
          <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
            <button
              type="button"
              onClick={() => onOpenBrandingModal?.()}
              title="Cambiar Avatar, Logo o Portada (PC / Móvil)"
              className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#FFCD00] shadow-2xl shrink-0 ring-4 ring-[#FFCD00]/20 group cursor-pointer"
            >
              <img
                src={tenant.avatar_url}
                alt={tenant.agent_name}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-5 h-5 text-[#FFCD00]" />
              </div>
              <div className="absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-[#0A192F]/90 border border-[#FFCD00]/70 flex items-center justify-center sm:hidden">
                <Camera className="w-3.5 h-3.5 text-[#FFCD00]" />
              </div>
            </button>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {tenant.brand_logo_url ? (
                  <button
                    type="button"
                    onClick={() => onOpenBrandingModal?.()}
                    title="Cambiar tu Logo"
                    className="h-8 px-2 rounded-xl bg-white border border-white/40 flex items-center justify-center shadow-sm cursor-pointer hover:scale-102 transition-transform"
                  >
                    <img
                      src={tenant.brand_logo_url}
                      alt={`Logo ${tenant.name}`}
                      className="max-h-5 max-w-[100px] object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ) : (
                  onOpenBrandingModal && (
                    <button
                      type="button"
                      onClick={() => onOpenBrandingModal()}
                      className="h-7 px-2.5 rounded-xl bg-[#FFCD00] text-[#0A192F] text-[10px] font-black flex items-center gap-1 shadow-xs cursor-pointer"
                    >
                      <Camera className="w-3 h-3" />
                      <span>Subir tu Logo</span>
                    </button>
                  )
                )}
                {onOpenLocationsModal ? (
                  <button
                    type="button"
                    onClick={onOpenLocationsModal}
                    title="Gestionar Ciudades y Distritos"
                    className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-[#FFCD00] font-mono truncate transition cursor-pointer"
                  >
                    <MapPin className="w-3 h-3 text-[#FFCD00] shrink-0" />
                    <span className="truncate underline decoration-white/30 underline-offset-2">{tenant.location}</span>
                  </button>
                ) : (
                  <span className="text-xs text-slate-300 font-mono truncate">
                    {tenant.location}
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white truncate">
                {tenant.agent_name}
              </h1>

              <p className="text-xs text-slate-300 break-words">
                {tenant.name} · <span className="font-mono text-[#FFCD00] break-all">@{tenant.username || tenant.slug}</span>
              </p>
            </div>
          </div>

          {/* Quick Share Link Pill */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            <div className="flex items-center justify-between gap-2 bg-black/40 backdrop-blur-md border border-white/20 px-3.5 py-2 rounded-2xl text-xs font-mono text-white shadow-inner min-w-0">
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <span className="text-slate-400 text-[11px] shrink-0">Web:</span>
                <span className="font-bold text-[#FFCD00] truncate">{publicPortfolioUrl}</span>
              </div>
              <button
                onClick={handleCopyLink}
                title="Copiar enlace público"
                className="p-1.5 hover:bg-white/20 rounded-lg transition text-slate-300 hover:text-white cursor-pointer shrink-0"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-[#FFCD00]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex items-center gap-2">
              {onOpenBrandingModal && (
                <button
                  type="button"
                  onClick={onOpenBrandingModal}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold bg-white/15 hover:bg-white/25 text-white rounded-2xl transition border border-white/25 cursor-pointer min-h-[42px]"
                >
                  <Camera className="w-3.5 h-3.5 text-[#FFCD00] shrink-0" />
                  <span>Logo y Avatar</span>
                </button>
              )}

              <button
                onClick={() => onNavigate('ventas')}
                className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-black bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-2xl transition shadow-lg cursor-pointer min-h-[42px]"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
                <span>Canal Ventas</span>
              </button>

              <button
                onClick={() => onNavigate('publico')}
                className="xs:col-span-2 sm:col-span-1 flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white rounded-2xl transition border border-white/20 cursor-pointer min-h-[42px]"
              >
                <span>Catálogo Web</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#FFCD00] shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Key Metrics Grid in Frosted Glass with Amarillo CAT Highlights */}
      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Metric 1: Propiedades Activas */}
        <div
          onClick={() => onNavigate('portafolio')}
          className="glass-card rounded-3xl p-5 shadow-xs hover:-translate-y-1 transition-all duration-200 cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Propiedades Activas</span>
            <div className="w-9 h-9 rounded-xl bg-[#0A192F] text-[#FFCD00] flex items-center justify-center group-hover:scale-110 transition-transform shadow-md">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#0A192F] mt-3 tabular-nums tracking-tight">
            {activeProperties.length}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>{tenantProperties.length} en inventario</span>
            <span className="text-[#0A192F] font-bold group-hover:text-[#FFCD00] group-hover:underline flex items-center gap-0.5 transition-colors">
              Ver lista <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Metric 2: Leads Nuevos */}
        <div
          onClick={() => onNavigate('crm')}
          className="glass-card rounded-3xl p-5 shadow-xs hover:-translate-y-1 transition-all duration-200 cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Leads Nuevos</span>
            <div className="w-9 h-9 rounded-xl bg-[#FFCD00] text-[#0A192F] flex items-center justify-center group-hover:scale-110 transition-transform shadow-md">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#0A192F] mt-3 tabular-nums tracking-tight">
            {newLeads.length}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>{tenantLeads.length} en embudo activo</span>
            <span className="text-[#0A192F] font-bold group-hover:text-[#FFCD00] group-hover:underline flex items-center gap-0.5 transition-colors">
              Abrir CRM <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Metric 3: Citas Hoy */}
        <div
          onClick={() => onNavigate('agenda')}
          className="glass-card rounded-3xl p-5 shadow-xs hover:-translate-y-1 transition-all duration-200 cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Citas Hoy</span>
            <div className="w-9 h-9 rounded-xl bg-[#0A192F] text-[#FFCD00] flex items-center justify-center group-hover:scale-110 transition-transform shadow-md">
              <CalendarClock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#0A192F] mt-3 tabular-nums tracking-tight">
            {todayAppointments.length}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>Visitas agendadas</span>
            <span className="text-[#0A192F] font-bold group-hover:text-[#FFCD00] group-hover:underline flex items-center gap-0.5 transition-colors">
              Agenda <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Metric 4: Cartera en Gestión */}
        <div className="glass-card rounded-3xl p-5 shadow-xs hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cartera en Gestión</span>
            <div className="w-9 h-9 rounded-xl bg-[#FFCD00] text-[#0A192F] flex items-center justify-center shadow-md">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#0A192F] mt-3 tabular-nums tracking-tight">
            {formatPEN(portfolioTotalPEN)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Valor inventariado en Soles (PEN S/.)
          </div>
        </div>
      </div>

      {/* 3. CRM Canvas Feature Spotlight (Azul Presidente + Amarillo CAT) */}
      <div 
        onClick={() => onNavigate('crm')}
        className="glass-presidential rounded-3xl p-5 sm:p-8 text-white shadow-2xl border border-white/20 cursor-pointer group hover:border-[#FFCD00] transition-all duration-300 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-80 h-full bg-[#FFCD00]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6 relative z-10">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFCD00] text-[#0A192F] text-[11px] sm:text-xs font-black shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
              <span>CRM Espacial · Lienzo Canvas</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white group-hover:text-[#FFCD00] transition-colors">
              Grafo Espacial de Relaciones entre Compradores e Inmuebles
            </h2>
            <p className="text-xs text-slate-200 leading-relaxed">
              Visualiza nodos de prospectos y propiedades de Cayma, Yanahuara y Cerro Colorado en un lienzo 2D con cables en Amarillo CAT que conectan clientes en tiempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex -space-x-3 overflow-hidden p-1">
              {tenantProperties.slice(0, 3).map((p) => (
                <img
                  key={p.id}
                  src={p.image_url}
                  alt={p.title}
                  className="inline-block h-10 w-10 sm:h-11 sm:w-11 rounded-full ring-2 ring-[#FFCD00] object-cover"
                />
              ))}
            </div>

            <button
              onClick={() => onNavigate('crm')}
              className="flex-1 sm:flex-initial px-5 py-2.5 bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-2xl text-xs font-black transition shadow-lg flex items-center justify-center gap-2 min-h-[42px]"
            >
              <GitBranch className="w-4 h-4 text-[#0A192F] shrink-0" />
              <span>Abrir Lienzo Canvas</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Split Section: Today's Appointments & Territory Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Today's Visits in Glass Panel */}
        <div className="lg:col-span-2 glass-white rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-4 mb-4">
              <div>
                <h3 className="text-base font-black text-[#0A192F]">
                  Agenda de Citas para Hoy ({todayAppointments.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Visitas guiadas coordinadas en Arequipa
                </p>
              </div>

              <button
                onClick={() => onNavigate('agenda')}
                className="text-xs font-bold text-[#0A192F] hover:text-[#FFCD00] flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Ver calendario completo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {displayAppointments.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs space-y-1">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="font-semibold text-slate-700">No tienes citas agendadas.</p>
                <p className="text-slate-400">Puedes programar visitas desde el portafolio o el CRM.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {displayAppointments.map((app) => {
                  const lead = tenantLeads.find((l) => l.id === app.lead_id);
                  const prop = tenantProperties.find((p) => p.id === app.property_id);
                  const waMsg = `Hola ${lead?.full_name || 'cliente'}, le saluda ${tenant.agent_name}. Le escribo para confirmar nuestra visita de hoy a las ${app.time_slot} hrs a: ${prop?.title || 'inmueble'}.`;

                  return (
                    <div key={app.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0A192F] text-sm">
                            {lead?.full_name || 'Prospecto'}
                          </span>
                          <span aria-hidden="true" className="text-xs text-slate-400">·</span>
                          <span className="inline-flex items-center gap-1 text-xs font-mono font-bold bg-[#0A192F] text-[#FFCD00] px-2 py-0.5 rounded-lg shadow-xs">
                            <Clock className="w-3 h-3 text-[#FFCD00]" />
                            {app.time_slot} hrs
                          </span>
                          <span className="text-xs text-slate-500 capitalize">
                            ({app.visit_type})
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 flex items-start gap-1.5 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span className="font-bold text-slate-800 break-words">
                            {prop?.title}{' '}
                            <span className="text-slate-400 font-normal">({prop?.district})</span>
                          </span>
                        </div>

                        {app.notes && (
                          <p className="text-xs text-slate-500 italic break-words">
                            "{app.notes}"
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                        {lead?.phone && (
                          <a
                            href={formatWhatsAppLink(lead.phone, waMsg)}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0A192F] bg-[#FFCD00] hover:bg-[#E6B800] rounded-xl transition shadow-xs min-h-[40px]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Confirmar WhatsApp</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200/80 flex flex-col xs:flex-row xs:items-center justify-between gap-2">
            <span className="text-xs text-slate-500">
              Visitas presenciales y virtuales coordinadas en Arequipa.
            </span>
            <button
              onClick={() => onNavigate('agenda')}
              className="text-xs font-black text-[#0A192F] hover:text-[#FFCD00] cursor-pointer transition-colors text-left xs:text-right py-1"
            >
              + Programar Nueva Cita
            </button>
          </div>
        </div>

        {/* Right: Distribution by District */}
        <div className="space-y-6">
          <div className="glass-white rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0A192F] truncate">
                  Inmuebles por Distrito
                </h3>
                <span className="text-[11px] text-slate-500 block truncate">
                  {tenant.location}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onOpenLocationsModal && (
                  <button
                    type="button"
                    onClick={onOpenLocationsModal}
                    className="px-2.5 py-1 text-[11px] font-bold text-[#0A192F] bg-[#FFCD00]/25 hover:bg-[#FFCD00] border border-[#FFCD00]/60 rounded-lg transition cursor-pointer flex items-center gap-1"
                    title="Agregar, modificar o eliminar ciudades y distritos"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>Ubicaciones</span>
                  </button>
                )}
                <span className="text-xs text-slate-400 font-mono font-bold tabular-nums">{tenantProperties.length}</span>
              </div>
            </div>

            <div className="space-y-3">
              {Object.entries(districtCounts).length === 0 ? (
                <p className="text-xs text-slate-400">Sin inmuebles registrados.</p>
              ) : (
                Object.entries(districtCounts).map(([distrito, count]) => {
                  const percentage = Math.round((count / (tenantProperties.length || 1)) * 100);

                  return (
                    <div key={distrito} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 font-medium flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {distrito}
                        </span>
                        <span className="font-mono font-bold text-[#0A192F] tabular-nums">
                          {count} ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#0A192F] h-full rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-2">
              <button
                onClick={onOpenNewPropertyModal}
                className="w-full py-2.5 px-3 text-xs font-black text-white bg-[#0A192F] hover:bg-[#15335b] rounded-2xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-3.5 h-3.5 text-[#FFCD00]" />
                <span>Publicar Nueva Propiedad</span>
              </button>
            </div>
          </div>

          {/* Quick Lead Capture button */}
          <div className="glass-white rounded-3xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#0A192F]">
              Captura Rápida de Prospectos
            </h3>
            <p className="text-xs text-slate-500">
              Registra un comprador interesado y asígnalo inmediatamente al lienzo Canvas.
            </p>
            <button
              onClick={onOpenNewLeadModal}
              className="w-full py-2 px-3 text-xs font-bold text-[#0A192F] bg-[#FFCD00] hover:bg-[#E6B800] rounded-2xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Registrar Lead en CRM</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
