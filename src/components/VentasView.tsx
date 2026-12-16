import React, { useState } from 'react';
import { Tenant, Property } from '../types';
import { formatPEN } from '../utils/formatters';
import { PropertyImageGallery } from './PropertyImageGallery';
import { DEFAULT_AREQUIPA_DISTRICTS, getAllTenantDistricts } from '../utils/locations';
import { 
  Building2, 
  MapPin, 
  Bed, 
  Bath, 
  Maximize, 
  Car, 
  MessageCircle, 
  Calendar, 
  Copy, 
  Check, 
  Share2, 
  ExternalLink, 
  Search, 
  Sparkles, 
  Star, 
  Clock, 
  Phone, 
  User, 
  X, 
  Send,
  Layers,
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

interface VentasViewProps {
  tenant: Tenant;
  properties: Property[];
  onScheduleVisit: (appointmentData: {
    property_id: string;
    client_name: string;
    client_phone: string;
    client_email?: string;
    date: string;
    time_slot: string;
    visit_type: 'presencial' | 'virtual';
    notes?: string;
  }) => Promise<void> | void;
  onNavigateToPublic: () => void;
}

export const AREQUIPA_DISTRICTS = DEFAULT_AREQUIPA_DISTRICTS.slice(0, 8);

export const VentasView: React.FC<VentasViewProps> = ({
  tenant,
  properties,
  onScheduleVisit,
  onNavigateToPublic,
}) => {
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('todos');
  const [filterType, setFilterType] = useState('todos');
  const [maxPrice, setMaxPrice] = useState<number>(2000000);

  // Copy Feedback
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal de Reservar Visita
  const [selectedPropertyForVisit, setSelectedPropertyForVisit] = useState<Property | null>(null);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [isSubmittingVisit, setIsSubmittingVisit] = useState(false);

  // Visit Form State
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('+51 9');
  const [clientEmail, setClientEmail] = useState('');
  const [visitDate, setVisitDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [visitTime, setVisitTime] = useState('10:30 AM');
  const [visitType, setVisitType] = useState<'presencial' | 'virtual'>('presencial');
  const [visitNotes, setVisitNotes] = useState('');

  const tenantProps = properties.filter((p) => p.tenant_id === tenant.id);
  const displayProperties = tenantProps;
  const availableDistricts = getAllTenantDistricts(tenant, tenantProps);

  // Filtered Properties
  const filteredProperties = displayProperties.filter((p) => {
    if (filterDistrict !== 'todos' && p.district !== filterDistrict) return false;
    if (filterType !== 'todos' && p.property_type !== filterType) return false;
    if (p.price_pen > maxPrice) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchAddress = p.address.toLowerCase().includes(q);
      const matchDistrict = p.district.toLowerCase().includes(q);
      if (!matchTitle && !matchAddress && !matchDistrict) return false;
    }
    return true;
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getExclusivePropertyLink = (prop: Property) => {
    const baseUrl = window.location.origin;
    const basePath = import.meta.env.BASE_URL || '/';
    return `${baseUrl}${basePath}#p-${tenant.slug}-${prop.slug || prop.id}`;
  };

  const getCatalogLink = () => {
    const baseUrl = window.location.origin;
    const basePath = import.meta.env.BASE_URL || '/';
    return `${baseUrl}${basePath}#catalogo-${tenant.slug}`;
  };

  const handleCopyLink = (textToCopy: string, identifier: string, label: string) => {
    navigator.clipboard.writeText(textToCopy);
    setCopiedLink(identifier);
    showToast(`¡${label} copiado al portapapeles! Listo para enviar a tu cliente.`);
    setTimeout(() => setCopiedLink(null), 2500);
  };

  // Generador de Mensaje de WhatsApp para el cliente final
  const handleOpenWhatsAppShare = (prop: Property) => {
    const exclusiveLink = getExclusivePropertyLink(prop);
    const usdRef = Math.round((prop.price_pen || 0) / 3.75);

    const message = `Hola! Te saluda ${tenant.agent_name}. Te comparto la ficha comercial exclusiva de esta propiedad en Arequipa:\n\n` +
      `🏠 *${prop.title}*\n` +
      `📍 *Ubicación:* ${prop.address}, ${prop.district}\n` +
      `💰 *Precio:* ${formatPEN(prop.price_pen)} (aprox. $${usdRef.toLocaleString('en-US')} USD)\n` +
      `📐 *Características:* ${prop.bedrooms} dorms · ${prop.bathrooms} baños · ${prop.area_m2} m²\n\n` +
      `🔗 *Ver fotos y detalles exclusivos aquí:* ${exclusiveLink}\n\n` +
      `¿Deseas que coordinemos una visita presencial para conocerla?`;

    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const handleOpenVisitModal = (prop: Property) => {
    setSelectedPropertyForVisit(prop);
    setIsVisitModalOpen(true);
  };

  const handleSubmitVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropertyForVisit || !clientName.trim() || !clientPhone.trim()) return;

    setIsSubmittingVisit(true);
    try {
      await onScheduleVisit({
        property_id: selectedPropertyForVisit.id,
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
        client_email: clientEmail.trim(),
        date: visitDate,
        time_slot: visitTime,
        visit_type: visitType,
        notes: visitNotes.trim(),
      });

      showToast(`¡Visita reservada con éxito para ${clientName}! Agendada para el ${visitDate} a las ${visitTime}.`);
      setIsVisitModalOpen(false);

      // Reset
      setClientName('');
      setClientPhone('+51 9');
      setClientEmail('');
      setVisitNotes('');
    } catch (err) {
      console.error('Error al agendar visita:', err);
    } finally {
      setIsSubmittingVisit(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* Toast de confirmación flotante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0A192F] text-[#FFCD00] border-2 border-[#FFCD00] text-xs px-4 sm:px-5 py-3 rounded-2xl flex items-center gap-3 shadow-2xl animate-in slide-in-from-bottom-4 duration-200 max-w-sm sm:max-w-md">
          <div className="w-5 h-5 rounded-full bg-[#FFCD00] text-[#0A192F] flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
          <span className="font-bold text-white text-xs">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white p-1 ml-auto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. Hero Showcase de Ventas: Azul Presidente + Amarillo CAT */}
      <div className="relative overflow-hidden rounded-3xl glass-presidential text-white p-5 sm:p-8 shadow-2xl border border-white/20">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-[#FFCD00]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-10 w-72 h-72 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0 max-w-2xl">
            <div
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border border-[#FFCD00]/60 shadow-lg shrink-0 flex items-center justify-center ${
                tenant.brand_logo_url ? 'bg-white p-1.5' : 'bg-[#0D2240]'
              }`}
            >
              <img
                src={tenant.brand_logo_url || tenant.avatar_url}
                alt={`Logo ${tenant.name}`}
                className={`w-full h-full ${tenant.brand_logo_url ? 'object-contain' : 'object-cover'}`}
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-black text-[#FFCD00]">{tenant.name}</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="text-slate-300 font-mono truncate">
                  {tenant.agent_name} ({tenant.location || 'Arequipa, Perú'})
                </span>
              </div>

              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                Portafolio de Ventas para Clientes
              </h1>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Comparte fichas inmobiliarias exclusivas por WhatsApp, agenda visitas presenciales y envía links personalizados a tus compradores en {tenant.location || 'Arequipa, Perú'}.
              </p>
            </div>
          </div>

          {/* Enlace Global del Catálogo Comercial */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-black/40 backdrop-blur-md border border-white/20 p-3.5 rounded-2xl shadow-inner shrink-0 min-w-0">
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Link Exclusivo de tu Catálogo
              </span>
              <div className="text-xs font-mono font-bold text-[#FFCD00] truncate max-w-full sm:max-w-[220px]">
                miapp.com/p/{tenant.slug}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => handleCopyLink(getCatalogLink(), 'catalog', 'Link del catálogo')}
                className="flex-1 sm:flex-initial px-3.5 py-2.5 text-xs font-black bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-xl transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
                title="Copiar link del catálogo completo"
              >
                {copiedLink === 'catalog' ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Link</span>
                  </>
                )}
              </button>

              <button
                onClick={onNavigateToPublic}
                className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition cursor-pointer border border-white/15 min-h-[40px] min-w-[40px] flex items-center justify-center"
                title="Abrir vista pública del catálogo"
              >
                <ExternalLink className="w-4 h-4 text-[#FFCD00]" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Barra de Filtros y Búsqueda Comercial */}
      <div className="glass-card bg-white rounded-3xl border border-slate-200/90 p-3.5 sm:p-5 shadow-xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por título, dirección o distrito en Arequipa..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A192F] focus:bg-white transition font-medium"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex items-center gap-2">
          {/* Distrito */}
          <select
            value={filterDistrict}
            onChange={(e) => setFilterDistrict(e.target.value)}
            className="px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-bold focus:ring-2 focus:ring-[#0A192F] cursor-pointer min-h-[42px]"
          >
            <option value="todos">Todos los Distritos</option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          {/* Tipo de Inmueble */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-bold focus:ring-2 focus:ring-[#0A192F] capitalize cursor-pointer min-h-[42px]"
          >
            <option value="todos">Todos los Tipos</option>
            <option value="departamento">Departamento</option>
            <option value="casa">Casa</option>
            <option value="terreno">Terreno</option>
            <option value="oficina">Oficina</option>
            <option value="local">Local Comercial</option>
          </select>

          {/* Rango Presupuesto */}
          <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 min-h-[42px]">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Hasta:</span>
              <span className="font-black text-[#0A192F] font-mono tabular-nums">{formatPEN(maxPrice)}</span>
            </div>
            <input
              type="range"
              min={200000}
              max={2500000}
              step={50000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-24 sm:w-20 accent-[#0A192F] cursor-pointer ml-1"
            />
          </div>
        </div>
      </div>

      {/* 3. Grid de Propiedades en Ventas */}
      {filteredProperties.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 space-y-3 shadow-xs">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-800 text-sm">No hay propiedades con los filtros seleccionados</h3>
          <p className="text-xs text-slate-400">Intenta ajustar el presupuesto o distrito para ver más opciones en Arequipa.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {filteredProperties.map((prop) => {
            const exclusiveLink = getExclusivePropertyLink(prop);
            const usdRef = Math.round((prop.price_pen || 0) / 3.75);
            const isCopied = copiedLink === prop.id;

            return (
              <div
                key={prop.id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Galería interactiva hasta 4 fotos */}
                  <PropertyImageGallery
                    imageUrl={prop.image_url}
                    galleryUrls={prop.gallery_urls}
                    title={prop.title}
                    topLeftOverlay={
                      <span className="bg-white/95 backdrop-blur text-[#0A192F] text-[11px] font-black px-2.5 py-0.5 rounded-lg shadow-xs capitalize">
                        {prop.property_type}
                      </span>
                    }
                    topRightOverlay={
                      <div className="flex items-center gap-1.5">
                        {prop.featured && (
                          <span className="bg-[#FFCD00] text-[#0A192F] text-[10px] font-black px-2 py-0.5 rounded-lg shadow-xs flex items-center gap-1">
                            <Star className="w-3 h-3 fill-[#0A192F]" />
                            Destacada
                          </span>
                        )}
                        <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-lg shadow-xs capitalize">
                          {prop.status}
                        </span>
                      </div>
                    }
                  />

                  {/* Detalles Comerciales */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-2xl font-black text-[#0A192F] tabular-nums tracking-tight">
                        {formatPEN(prop.price_pen)}
                      </div>
                      <div className="text-xs font-mono text-slate-500 font-semibold">
                        ~ ${usdRef.toLocaleString('en-US')} USD
                      </div>
                    </div>

                    <h3 className="font-bold text-[#0A192F] text-sm leading-snug line-clamp-2 group-hover:text-blue-700 transition-colors">
                      {prop.title}
                    </h3>

                    <p className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
                      <span className="truncate">{prop.address}, {prop.district}</span>
                    </p>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {prop.description}
                    </p>

                    {/* Especificaciones */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-medium">
                      {prop.bedrooms > 0 && (
                        <span className="flex items-center gap-1">
                          <Bed className="w-3.5 h-3.5 text-slate-400" />
                          {prop.bedrooms} dorms.
                        </span>
                      )}
                      {prop.bathrooms > 0 && (
                        <span className="flex items-center gap-1">
                          <Bath className="w-3.5 h-3.5 text-slate-400" />
                          {prop.bathrooms} bñs.
                        </span>
                      )}
                      {(prop.parking_spots ?? 0) > 0 && (
                        <span className="flex items-center gap-1">
                          <Car className="w-3.5 h-3.5 text-slate-400" />
                          {prop.parking_spots} coch.
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Maximize className="w-3.5 h-3.5 text-slate-400" />
                        {prop.area_m2} m²
                      </span>
                    </div>

                    {/* Link Exclusivo para Enviar al Cliente Final */}
                    <div className="pt-2 border-t border-slate-100 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Link Exclusivo para Cliente:
                        </span>
                        <button
                          onClick={() => handleCopyLink(exclusiveLink, prop.id, 'Link exclusivo')}
                          className="text-[11px] font-black text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                              <span className="text-emerald-600">¡Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar Link</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="px-2.5 py-1.5 bg-slate-100/90 rounded-xl font-mono text-[10px] text-slate-600 truncate select-all border border-slate-200">
                        {exclusiveLink}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botones de Acción Comercial: Reservar Visita & WhatsApp */}
                <div className="p-3.5 sm:p-4 bg-slate-50/90 border-t border-slate-100 grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2.5">
                  {/* Botón: Reservar Visita */}
                  <button
                    onClick={() => handleOpenVisitModal(prop)}
                    className="py-2.5 px-3 text-xs font-black text-[#0A192F] bg-white hover:bg-slate-100 border border-slate-300 rounded-2xl transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer hover:border-slate-400 min-h-[44px]"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
                    <span>Reservar Visita</span>
                  </button>

                  {/* Botón: WhatsApp */}
                  <button
                    onClick={() => handleOpenWhatsAppShare(prop)}
                    className="py-2.5 px-3 text-xs font-black text-[#0A192F] bg-[#FFCD00] hover:bg-[#E6B800] rounded-2xl transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: RESERVAR VISITA PARA CLIENTE FINAL */}
      {/* ============================================================== */}
      {isVisitModalOpen && selectedPropertyForVisit && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-0 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-none sm:rounded-3xl max-w-lg w-full border-0 sm:border border-slate-200 shadow-2xl overflow-hidden h-dvh sm:h-auto sm:max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95">
            {/* Header Modal */}
            <div className="px-4 sm:px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#FFCD00] text-[#0A192F] flex items-center justify-center font-bold shrink-0">
                  <Calendar className="w-4 h-4 text-[#0A192F]" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm sm:text-base text-white truncate">
                    Reservar Visita Guiada
                  </h3>
                  <p className="text-[11px] text-slate-300 truncate">
                    Propiedad: <span className="text-[#FFCD00] font-bold">{selectedPropertyForVisit.district}</span>
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsVisitModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inmueble Snapshot */}
            <div className="p-3 sm:p-4 bg-slate-50 border-b border-slate-100 flex items-center gap-3 shrink-0">
              <img
                src={selectedPropertyForVisit.image_url}
                alt={selectedPropertyForVisit.title}
                className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-slate-200"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold uppercase text-blue-700 block truncate">
                  {selectedPropertyForVisit.property_type} · {selectedPropertyForVisit.district}
                </span>
                <h4 className="text-xs font-bold text-slate-900 truncate">
                  {selectedPropertyForVisit.title}
                </h4>
                <span className="text-xs font-black text-slate-900 tabular-nums">
                  {formatPEN(selectedPropertyForVisit.price_pen)}
                </span>
              </div>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSubmitVisit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Nombre Completo del Cliente *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Ej: Ing. Jorge Valdivia"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0A192F] font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Teléfono / WhatsApp *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="+51 954 112 233"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-mono font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Modalidad de Visita
                  </label>
                  <select
                    value={visitType}
                    onChange={(e) => setVisitType(e.target.value as 'presencial' | 'virtual')}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-white font-bold"
                  >
                    <option value="presencial">📍 Visita Presencial In Situ</option>
                    <option value="virtual">💻 Recorrido Virtual / Videollamada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Fecha de la Visita *
                  </label>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Horario Preferido
                  </label>
                  <select
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-white font-medium"
                  >
                    <option value="09:00 AM">09:00 AM (Mañana)</option>
                    <option value="10:30 AM">10:30 AM (Mañana)</option>
                    <option value="12:00 PM">12:00 PM (Mediodía)</option>
                    <option value="03:00 PM">03:00 PM (Tarde)</option>
                    <option value="04:30 PM">04:30 PM (Tarde)</option>
                    <option value="06:00 PM">06:00 PM (Anochecer)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Notas adicionales o requerimientos del cliente
                </label>
                <textarea
                  rows={2}
                  placeholder="Ej: Cliente con crédito pre-aprobado BCP, busca verificar vista y cocheras..."
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                  className="w-full p-2.5 text-xs border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsVisitModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[42px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingVisit}
                  className="px-5 py-2.5 text-xs font-black bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  {isSubmittingVisit ? (
                    <span>Registrando...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#FFCD00]" />
                      <span>Confirmar Reserva de Visita</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
