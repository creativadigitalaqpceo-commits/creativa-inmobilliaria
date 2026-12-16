import React, { useMemo, useState } from 'react';
import { Appointment, Lead, Property, PropertyStatus, PropertyType, Tenant } from '../types';
import { formatPEN } from '../utils/formatters';
import {
  ArrowUpDown,
  BarChart3,
  Building2,
  CalendarCheck,
  Download,
  Filter,
  Layers,
  MapPin,
  RotateCcw,
  TrendingUp,
  Users,
} from 'lucide-react';

interface AnalisisViewProps {
  mode?: 'tenant' | 'global';
  tenant?: Tenant;
  tenants?: Tenant[];
  properties: Property[];
  leads: Lead[];
  appointments: Appointment[];
}

type SortField = 'price_pen' | 'price_per_m2' | 'area_m2';
type SortOrder = 'desc' | 'asc';

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  departamento: 'Departamento',
  casa: 'Casa',
  terreno: 'Terreno',
  oficina: 'Oficina',
  local: 'Local Comercial',
};

const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  activa: 'Activa',
  reservada: 'Reservada',
  vendida: 'Vendida',
};

const LEAD_STAGE_META: Array<{
  key: Lead['status'];
  label: string;
  barClass: string;
}> = [
  { key: 'nuevo', label: 'Nuevos', barClass: 'bg-slate-700' },
  { key: 'contactado', label: 'Contactados', barClass: 'bg-blue-700' },
  { key: 'visita', label: 'En Visita', barClass: 'bg-[#FFCD00]' },
  { key: 'cerrado', label: 'Cerrados', barClass: 'bg-emerald-600' },
];

export const AnalisisView: React.FC<AnalisisViewProps> = ({
  mode = 'tenant',
  tenant,
  tenants = [],
  properties,
  leads,
  appointments,
}) => {
  const [selectedTenantId, setSelectedTenantId] = useState<string>('todos');
  const [typeFilter, setTypeFilter] = useState<string>('todos');
  const [districtFilter, setDistrictFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [sortField, setSortField] = useState<SortField>('price_per_m2');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // 1. Base de datos aislada por tenant o global (SuperAdmin)
  const scopedProperties = useMemo(() => {
    if (mode === 'tenant' && tenant) {
      return properties.filter((p) => p.tenant_id === tenant.id);
    }
    if (mode === 'global' && selectedTenantId !== 'todos') {
      return properties.filter((p) => p.tenant_id === selectedTenantId);
    }
    return properties;
  }, [mode, tenant, properties, selectedTenantId]);

  const scopedLeads = useMemo(() => {
    if (mode === 'tenant' && tenant) {
      return leads.filter((l) => l.tenant_id === tenant.id);
    }
    if (mode === 'global' && selectedTenantId !== 'todos') {
      return leads.filter((l) => l.tenant_id === selectedTenantId);
    }
    return leads;
  }, [mode, tenant, leads, selectedTenantId]);

  const scopedAppointments = useMemo(() => {
    if (mode === 'tenant' && tenant) {
      return appointments.filter((a) => a.tenant_id === tenant.id);
    }
    if (mode === 'global' && selectedTenantId !== 'todos') {
      return appointments.filter((a) => a.tenant_id === selectedTenantId);
    }
    return appointments;
  }, [mode, tenant, appointments, selectedTenantId]);

  const availableDistricts = useMemo(() => {
    const set = new Set<string>();
    scopedProperties.forEach((p) => {
      if (p.district) set.add(p.district);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [scopedProperties]);

  // 2. Propiedades filtradas según selectores
  const filteredProperties = useMemo(() => {
    return scopedProperties.filter((p) => {
      if (typeFilter !== 'todos' && p.property_type !== typeFilter) return false;
      if (districtFilter !== 'todos' && p.district !== districtFilter) return false;
      if (statusFilter !== 'todos' && p.status !== statusFilter) return false;
      return true;
    });
  }, [scopedProperties, typeFilter, districtFilter, statusFilter]);

  const hasActiveFilters =
    (mode === 'global' && selectedTenantId !== 'todos') ||
    typeFilter !== 'todos' ||
    districtFilter !== 'todos' ||
    statusFilter !== 'todos';

  const handleResetFilters = () => {
    setSelectedTenantId('todos');
    setTypeFilter('todos');
    setDistrictFilter('todos');
    setStatusFilter('todos');
  };

  // 3. Cálculos analíticos reales
  const totalValuePEN = useMemo(
    () => filteredProperties.reduce((sum, p) => sum + (Number(p.price_pen) || 0), 0),
    [filteredProperties]
  );

  const totalAreaM2 = useMemo(
    () => filteredProperties.reduce((sum, p) => sum + (Number(p.area_m2) || 0), 0),
    [filteredProperties]
  );

  const avgTicketPEN = filteredProperties.length > 0 ? totalValuePEN / filteredProperties.length : 0;
  const avgPricePerM2 = totalAreaM2 > 0 ? totalValuePEN / totalAreaM2 : 0;

  const closedLeadsCount = scopedLeads.filter((l) => l.status === 'cerrado').length;
  const conversionRate =
    scopedLeads.length > 0 ? (closedLeadsCount / scopedLeads.length) * 100 : 0;
  const totalLeadDemandPEN = scopedLeads.reduce((sum, l) => sum + (Number(l.budget_pen) || 0), 0);

  const completedAppointments = scopedAppointments.filter((a) => a.status === 'completada').length;
  const scheduledAppointments = scopedAppointments.filter((a) => a.status === 'programada').length;
  const activeAppointmentsCount = completedAppointments + scheduledAppointments;
  const appointmentEffectiveness =
    scopedAppointments.length > 0
      ? (activeAppointmentsCount / scopedAppointments.length) * 100
      : 0;

  // 4. Análisis por distrito
  const districtBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { district: string; count: number; totalPEN: number; totalM2: number }
    >();
    filteredProperties.forEach((p) => {
      const key = p.district || 'Sin distrito';
      const prev = map.get(key) || { district: key, count: 0, totalPEN: 0, totalM2: 0 };
      prev.count += 1;
      prev.totalPEN += Number(p.price_pen) || 0;
      prev.totalM2 += Number(p.area_m2) || 0;
      map.set(key, prev);
    });
    return Array.from(map.values())
      .map((d) => ({
        ...d,
        avgPerM2: d.totalM2 > 0 ? d.totalPEN / d.totalM2 : 0,
      }))
      .sort((a, b) => b.totalPEN - a.totalPEN);
  }, [filteredProperties]);

  const maxDistrictPEN =
    districtBreakdown.length > 0 ? Math.max(...districtBreakdown.map((d) => d.totalPEN), 1) : 1;

  // 5. Embudo CRM y Fuentes
  const funnelBreakdown = useMemo(() => {
    const total = scopedLeads.length || 1;
    return LEAD_STAGE_META.map((stage) => {
      const stageLeads = scopedLeads.filter((l) => l.status === stage.key);
      const budgetSum = stageLeads.reduce((acc, l) => acc + (Number(l.budget_pen) || 0), 0);
      return {
        ...stage,
        count: stageLeads.length,
        percentage: Math.round((stageLeads.length / total) * 100),
        budgetSum,
      };
    });
  }, [scopedLeads]);

  const sourceBreakdown = useMemo(() => {
    const map = new Map<string, { source: string; count: number; closed: number }>();
    scopedLeads.forEach((l) => {
      const src = l.source || 'Directo';
      const curr = map.get(src) || { source: src, count: 0, closed: 0 };
      curr.count += 1;
      if (l.status === 'cerrado') curr.closed += 1;
      map.set(src, curr);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [scopedLeads]);

  // 6. Estado y Tipología
  const statusBreakdown = useMemo(() => {
    const statuses: Array<{ status: PropertyStatus; label: string; barClass: string }> = [
      { status: 'activa', label: 'Activas', barClass: 'bg-[#0A192F]' },
      { status: 'reservada', label: 'Reservadas', barClass: 'bg-[#FFCD00]' },
      { status: 'vendida', label: 'Vendidas', barClass: 'bg-emerald-600' },
    ];
    return statuses.map((item) => {
      const list = filteredProperties.filter((p) => p.status === item.status);
      const sumPEN = list.reduce((acc, p) => acc + (Number(p.price_pen) || 0), 0);
      return {
        ...item,
        count: list.length,
        sumPEN,
        sharePct: filteredProperties.length > 0 ? (list.length / filteredProperties.length) * 100 : 0,
      };
    });
  }, [filteredProperties]);

  const typeBreakdown = useMemo(() => {
    const map = new Map<PropertyType, { type: PropertyType; count: number; sumPEN: number }>();
    filteredProperties.forEach((p) => {
      const prev = map.get(p.property_type) || { type: p.property_type, count: 0, sumPEN: 0 };
      prev.count += 1;
      prev.sumPEN += Number(p.price_pen) || 0;
      map.set(p.property_type, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.sumPEN - a.sumPEN);
  }, [filteredProperties]);

  // 7. Ranking de propiedades ordenado
  const sortedProperties = useMemo(() => {
    return [...filteredProperties].sort((a, b) => {
      const aM2 = a.area_m2 > 0 ? a.price_pen / a.area_m2 : 0;
      const bM2 = b.area_m2 > 0 ? b.price_pen / b.area_m2 : 0;
      const valA = sortField === 'price_per_m2' ? aM2 : Number(a[sortField]) || 0;
      const valB = sortField === 'price_per_m2' ? bM2 : Number(b[sortField]) || 0;
      return sortOrder === 'desc' ? valB - valA : valA - valB;
    });
  }, [filteredProperties, sortField, sortOrder]);

  // 8. Comparativa global por cuenta (solo SuperAdmin)
  const tenantComparison = useMemo(() => {
    if (mode !== 'global') return [];
    return tenants
      .map((t) => {
        const tProps = properties.filter((p) => p.tenant_id === t.id);
        const tLeads = leads.filter((l) => l.tenant_id === t.id);
        const tApps = appointments.filter((a) => a.tenant_id === t.id);
        const totalPEN = tProps.reduce((sum, p) => sum + (Number(p.price_pen) || 0), 0);
        const totalM2 = tProps.reduce((sum, p) => sum + (Number(p.area_m2) || 0), 0);
        const closed = tLeads.filter((l) => l.status === 'cerrado').length;
        return {
          tenant: t,
          propCount: tProps.length,
          totalPEN,
          avgM2: totalM2 > 0 ? totalPEN / totalM2 : 0,
          leadCount: tLeads.length,
          conversionPct: tLeads.length > 0 ? (closed / tLeads.length) * 100 : 0,
          appCount: tApps.length,
        };
      })
      .sort((a, b) => b.totalPEN - a.totalPEN);
  }, [mode, tenants, properties, leads, appointments]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Exportar reporte CSV real
  const handleExportCsv = () => {
    const headers = [
      'Inmueble',
      'Tipo',
      'Distrito',
      'Estado',
      'Area_m2',
      'Precio_PEN',
      'Precio_por_m2_PEN',
    ];
    const rows = sortedProperties.map((p) => {
      const priceM2 = p.area_m2 > 0 ? Math.round(p.price_pen / p.area_m2) : 0;
      return [
        `"${(p.title || '').replace(/"/g, '""')}"`,
        PROPERTY_TYPE_LABELS[p.property_type] || p.property_type,
        `"${(p.district || '').replace(/"/g, '""')}"`,
        PROPERTY_STATUS_LABELS[p.status] || p.status,
        p.area_m2,
        p.price_pen,
        priceM2,
      ].join(',');
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analisis-inmobiliario-${mode === 'global' ? 'global' : tenant?.slug || 'cuenta'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Encabezado Analítico */}
      <div className="bg-[#0A192F] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-white/15 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#FFCD00] font-bold">
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Análisis de Mercado & Rendimiento Comercial</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="text-slate-300 font-normal">
              {mode === 'global' ? 'Consolidado Multi-Tenant' : tenant?.name}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {mode === 'global'
              ? 'Análisis Integral de Portafolios y Demanda'
              : 'Análisis de Cartera, Precios/m² y Embudo CRM'}
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            Indicadores calculados en tiempo real sobre inmuebles en Soles (PEN), valorización por distrito en Arequipa, conversión de prospectos y efectividad de visitas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={sortedProperties.length === 0}
            className="px-4 py-2.5 text-xs font-black bg-[#FFCD00] hover:bg-[#E6B800] disabled:opacity-50 text-[#0A192F] rounded-xl transition cursor-pointer flex items-center gap-2 shadow-md min-h-[42px] whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Descargar CSV</span>
          </button>
        </div>
      </div>

      {/* Barra de Filtros Interactivos */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0A192F] shrink-0">
          <Filter className="w-4 h-4 text-slate-500" />
          <span>Filtros de Análisis</span>
          <span className="text-slate-400 font-normal">
            ({filteredProperties.length} de {scopedProperties.length} inmuebles)
          </span>
        </div>

        <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex flex-wrap items-center gap-2">
          {mode === 'global' && (
            <select
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold cursor-pointer min-h-[40px]"
            >
              <option value="todos">Todas las cuentas ({tenants.length})</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold cursor-pointer min-h-[40px]"
          >
            <option value="todos">Todos los tipos</option>
            <option value="departamento">Departamentos</option>
            <option value="casa">Casas</option>
            <option value="terreno">Terrenos</option>
            <option value="oficina">Oficinas</option>
            <option value="local">Locales Comerciales</option>
          </select>

          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold cursor-pointer min-h-[40px]"
          >
            <option value="todos">Todos los distritos</option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold cursor-pointer min-h-[40px]"
          >
            <option value="todos">Todos los estados</option>
            <option value="activa">Activas</option>
            <option value="reservada">Reservadas</option>
            <option value="vendida">Vendidas</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 text-xs font-bold text-slate-700 hover:text-[#0A192F] bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restablecer</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 KPIs Analíticos Principales */}
      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Valor Total Analizado</span>
            <TrendingUp className="w-4 h-4 text-[#0A192F]" />
          </div>
          <div className="text-2xl font-black text-[#0A192F] tabular-nums tracking-tight">
            {formatPEN(totalValuePEN)}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            Ticket promedio: <strong className="text-slate-800">{formatPEN(avgTicketPEN)}</strong>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Precio Promedio por m²</span>
            <Layers className="w-4 h-4 text-[#0A192F]" />
          </div>
          <div className="text-2xl font-black text-[#0A192F] tabular-nums tracking-tight">
            {formatPEN(avgPricePerM2)} <span className="text-xs font-semibold text-slate-400">/ m²</span>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            Superficie total: <strong className="text-slate-800">{totalAreaM2.toLocaleString('es-PE')} m²</strong>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Conversión de Leads CRM</span>
            <Users className="w-4 h-4 text-[#0A192F]" />
          </div>
          <div className="text-2xl font-black text-[#0A192F] tabular-nums tracking-tight">
            {conversionRate.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {closedLeadsCount} cerrados de {scopedLeads.length} · Demanda {formatPEN(totalLeadDemandPEN)}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Visitas Activas / Realizadas</span>
            <CalendarCheck className="w-4 h-4 text-[#0A192F]" />
          </div>
          <div className="text-2xl font-black text-[#0A192F] tabular-nums tracking-tight">
            {appointmentEffectiveness.toFixed(0)}%
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {scheduledAppointments} programadas · {completedAppointments} completadas
          </div>
        </div>
      </div>

      {/* Estado Vacío si los filtros no arrojan resultados */}
      {filteredProperties.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#0A192F]">
              No hay inmuebles que coincidan con el análisis seleccionado
            </h3>
            <p className="text-xs text-slate-500">
              Ajusta el distrito, tipo de inmueble o restablece los filtros para visualizar las métricas.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 text-xs font-black bg-[#0A192F] text-[#FFCD00] rounded-xl cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restablecer Filtros</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Sección 2: Distribución Geográfica + Embudo Comercial */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Valor e Inventario por Distrito */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-black text-[#0A192F]">
                    Valorización e Inventario por Distrito
                  </h2>
                  <p className="text-xs text-slate-500">
                    Comparativa de capital inventariado y precio por m² en Arequipa
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {districtBreakdown.length} zonas
                </span>
              </div>

              <div className="space-y-4">
                {districtBreakdown.map((item) => {
                  const widthPct = Math.max(8, Math.round((item.totalPEN / maxDistrictPEN) * 100));
                  return (
                    <div key={item.district} className="space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-[#0A192F]">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{item.district}</span>
                          <span className="text-slate-400 font-normal">
                            · {item.count} {item.count === 1 ? 'inmueble' : 'inmuebles'}
                          </span>
                        </div>
                        <div className="font-mono text-xs tabular-nums flex items-center gap-2">
                          <span className="text-slate-500">{formatPEN(item.avgPerM2)}/m²</span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <strong className="text-[#0A192F]">{formatPEN(item.totalPEN)}</strong>
                        </div>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0A192F] rounded-full transition-all duration-300"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Embudo de Conversión CRM y Canales */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-sm font-black text-[#0A192F]">
                  Embudo Comercial CRM y Canales
                </h2>
                <p className="text-xs text-slate-500">
                  Distribución de prospectos y presupuesto estimado por etapa
                </p>
              </div>

              <div className="space-y-3.5">
                {funnelBreakdown.map((stage) => (
                  <div key={stage.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{stage.label}</span>
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        {stage.count} ({stage.percentage}%) · {formatPEN(stage.budgetSum)}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${stage.barClass}`}
                        style={{ width: `${Math.max(stage.count > 0 ? 6 : 0, stage.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <h3 className="text-xs font-bold text-[#0A192F]">Origen de Prospectos</h3>
                {sourceBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-400">Aún no hay prospectos registrados.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {sourceBreakdown.slice(0, 5).map((src) => (
                      <div
                        key={src.source}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-slate-700 font-medium truncate">{src.source}</span>
                        <span className="font-mono text-slate-600 tabular-nums shrink-0">
                          {src.count} leads · {src.closed} cerrados
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sección 3: Estado del Inventario y Distribución por Tipo */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Estado de Cartera */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-sm font-black text-[#0A192F]">
                  Distribución por Estado Comercial
                </h2>
                <p className="text-xs text-slate-500">
                  Proporción de capital activo, reservado y vendido
                </p>
              </div>

              {/* Barra segmentada */}
              <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden flex">
                {statusBreakdown.map((st) =>
                  st.sharePct > 0 ? (
                    <div
                      key={st.status}
                      className={`${st.barClass} h-full transition-all`}
                      style={{ width: `${st.sharePct}%` }}
                      title={`${st.label}: ${st.count}`}
                    />
                  ) : null
                )}
              </div>

              <div className="divide-y divide-slate-100">
                {statusBreakdown.map((st) => (
                  <div
                    key={st.status}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-sm ${st.barClass}`} />
                      <span className="font-bold text-slate-800">{st.label}</span>
                      <span className="text-slate-400 tabular-nums">
                        ({st.count} · {st.sharePct.toFixed(0)}%)
                      </span>
                    </div>
                    <span className="font-mono font-bold text-[#0A192F] tabular-nums">
                      {formatPEN(st.sumPEN)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tipología de Inmuebles */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-sm font-black text-[#0A192F]">
                  Composición por Tipo de Inmueble
                </h2>
                <p className="text-xs text-slate-500">
                  Volumen financiero y unidades por categoría
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {typeBreakdown.map((tb) => {
                  const pct = totalValuePEN > 0 ? (tb.sumPEN / totalValuePEN) * 100 : 0;
                  return (
                    <div
                      key={tb.type}
                      className="py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-800">
                          {PROPERTY_TYPE_LABELS[tb.type] || tb.type}
                        </span>
                        <span className="text-slate-400 ml-2 tabular-nums">
                          {tb.count} {tb.count === 1 ? 'unidad' : 'unidades'} · {pct.toFixed(0)}% del valor
                        </span>
                      </div>
                      <span className="font-mono font-bold text-[#0A192F] tabular-nums shrink-0">
                        {formatPEN(tb.sumPEN)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sección 4 (Solo SuperAdmin): Comparativa por Cuenta */}
          {mode === 'global' && tenantComparison.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-5 sm:px-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-black text-[#0A192F]">
                    Comparativa de Rendimiento por Cuenta Inmobiliaria
                  </h2>
                  <p className="text-xs text-slate-500">
                    Desempeño consolidado de inventario, precio/m², leads y citas por agencia
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {tenantComparison.length} cuentas
                </span>
              </div>

              <div className="md:hidden divide-y divide-slate-100">
                {tenantComparison.map((row) => (
                  <div key={row.tenant.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0A192F] truncate">{row.tenant.name}</span>
                      <span className="font-mono font-black text-[#0A192F] tabular-nums shrink-0">
                        {formatPEN(row.totalPEN)}
                      </span>
                    </div>
                    <div className="text-slate-500 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                      <span>{row.propCount} inmuebles</span>
                      <span>·</span>
                      <span>{formatPEN(row.avgM2)}/m²</span>
                      <span>·</span>
                      <span>{row.leadCount} leads ({row.conversionPct.toFixed(0)}% cierre)</span>
                      <span>·</span>
                      <span>{row.appCount} visitas</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-3 px-5">Cuenta / Titular</th>
                      <th className="py-3 px-4 text-right">Inmuebles</th>
                      <th className="py-3 px-4 text-right">Valor Cartera</th>
                      <th className="py-3 px-4 text-right">Prom. S/. / m²</th>
                      <th className="py-3 px-4 text-right">Leads CRM</th>
                      <th className="py-3 px-4 text-right">Conversión</th>
                      <th className="py-3 px-5 text-right">Visitas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tenantComparison.map((row) => (
                      <tr key={row.tenant.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-5">
                          <div className="font-bold text-[#0A192F]">{row.tenant.name}</div>
                          <div className="text-[11px] text-slate-500">{row.tenant.agent_name}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-800">
                          {row.propCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#0A192F]">
                          {formatPEN(row.totalPEN)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                          {formatPEN(row.avgM2)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {row.leadCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                          {row.conversionPct.toFixed(1)}%
                        </td>
                        <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                          {row.appCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sección 5: Ranking Detallado de Precio por m² */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="p-5 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-[#0A192F]">
                  Ranking de Valorización y Precio por m²
                </h2>
                <p className="text-xs text-slate-500">
                  Ordena el inventario por precio total, superficie o valor unitario por metro cuadrado
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleSort('price_per_m2')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer inline-flex items-center gap-1 min-h-[36px] ${
                    sortField === 'price_per_m2'
                      ? 'bg-[#0A192F] text-[#FFCD00]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>S/. / m²</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleSort('price_pen')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer inline-flex items-center gap-1 min-h-[36px] ${
                    sortField === 'price_pen'
                      ? 'bg-[#0A192F] text-[#FFCD00]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>Precio Total</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleSort('area_m2')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer inline-flex items-center gap-1 min-h-[36px] ${
                    sortField === 'area_m2'
                      ? 'bg-[#0A192F] text-[#FFCD00]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>Área m²</span>
                </button>
              </div>
            </div>

            {/* Vista Móvil */}
            <div className="md:hidden divide-y divide-slate-100">
              {sortedProperties.map((p) => {
                const unitM2 = p.area_m2 > 0 ? p.price_pen / p.area_m2 : 0;
                return (
                  <div key={p.id} className="p-4 space-y-1.5 text-xs">
                    <div className="font-bold text-[#0A192F]">{p.title}</div>
                    <div className="text-slate-500">
                      {PROPERTY_TYPE_LABELS[p.property_type]} · {p.district} · {PROPERTY_STATUS_LABELS[p.status]}
                    </div>
                    <div className="flex items-center justify-between pt-1 font-mono tabular-nums">
                      <span className="text-slate-600">
                        {p.area_m2} m² · <strong className="text-[#0A192F]">{formatPEN(unitM2)}/m²</strong>
                      </span>
                      <span className="font-black text-[#0A192F]">{formatPEN(p.price_pen)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vista Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 px-5">Propiedad</th>
                    <th className="py-3 px-4">Distrito</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Área</th>
                    <th className="py-3 px-4 text-right">Precio Total</th>
                    <th className="py-3 px-5 text-right">Precio / m²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedProperties.map((p) => {
                    const unitM2 = p.area_m2 > 0 ? p.price_pen / p.area_m2 : 0;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-5">
                          <div className="font-bold text-[#0A192F]">{p.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {PROPERTY_TYPE_LABELS[p.property_type] || p.property_type}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{p.district}</td>
                        <td className="py-3 px-4 text-slate-700">
                          {PROPERTY_STATUS_LABELS[p.status] || p.status}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {p.area_m2} m²
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#0A192F]">
                          {formatPEN(p.price_pen)}
                        </td>
                        <td className="py-3 px-5 text-right font-mono tabular-nums font-bold text-slate-800">
                          {formatPEN(unitM2)} / m²
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
