import React, { useState } from 'react';
import { Tenant, Property, PropertyType, PropertyStatus } from '../types';
import { formatPEN } from '../utils/formatters';
import { PropertyFormModal } from './PropertyFormModal';
import { PropertyImageGallery } from './PropertyImageGallery';
import { getAllTenantDistricts } from '../utils/locations';
import { 
  Building2, 
  MapPin, 
  Bed, 
  Bath, 
  Maximize, 
  Car,
  Plus, 
  Search, 
  ExternalLink, 
  Copy, 
  Check, 
  Edit, 
  Trash2, 
  Star,
  X,
  Layers,
  Sparkles,
  DollarSign
} from 'lucide-react';

interface PortfolioViewProps {
  tenant: Tenant;
  properties: Property[];
  onAddProperty: (property: Omit<Property, 'id' | 'created_at'>) => void;
  onUpdateProperty: (id: string, updates: Partial<Property>) => void;
  onDeleteProperty: (id: string) => void;
  onNavigateToPublic: () => void;
  isNewModalOpen: boolean;
  setIsNewModalOpen: (open: boolean) => void;
  onOpenLocationsModal?: () => void;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  tenant,
  properties,
  onAddProperty,
  onUpdateProperty,
  onDeleteProperty,
  onNavigateToPublic,
  isNewModalOpen,
  setIsNewModalOpen,
  onOpenLocationsModal,
}) => {
  const [copied, setCopied] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('todos');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [filterDistrict, setFilterDistrict] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Editing or duplicating state
  const [selectedPropertyForModal, setSelectedPropertyForModal] = useState<Property | null>(null);

  const tenantProperties = properties.filter((p) => p.tenant_id === tenant.id);
  const propsToDisplay = tenantProperties;
  const availableDistricts = getAllTenantDistricts(tenant, tenantProperties);

  // Filtered properties
  const filteredProperties = propsToDisplay.filter((p) => {
    if (filterType !== 'todos' && p.property_type !== filterType) return false;
    if (filterStatus !== 'todos' && p.status !== filterStatus) return false;
    if (filterDistrict !== 'todos' && p.district !== filterDistrict) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchAddress = p.address.toLowerCase().includes(q);
      const matchDistrict = p.district.toLowerCase().includes(q);
      if (!matchTitle && !matchAddress && !matchDistrict) return false;
    }
    return true;
  });

  const handleCopyPublicLink = () => {
    navigator.clipboard.writeText(`https://miapp.com/p/${tenant.slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenCreateModal = () => {
    setSelectedPropertyForModal(null);
    setIsNewModalOpen(true);
  };

  const handleOpenEditModal = (prop: Property) => {
    setSelectedPropertyForModal(prop);
    setIsNewModalOpen(true);
  };

  const handleDuplicateProperty = (prop: Property) => {
    // Clonar inmueble como base para uno nuevo
    const cloned: Property = {
      ...prop,
      id: '',
      title: `${prop.title} (Copia)`,
      slug: `${prop.slug}-copia`,
    };
    setSelectedPropertyForModal(cloned);
    setIsNewModalOpen(true);
    setSuccessToast(`Inmueble clonado como borrador. Revisa los datos y haz clic en Publicar.`);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  const handleModalSubmit = async (propertyData: Omit<Property, 'id' | 'created_at'>) => {
    if (selectedPropertyForModal && selectedPropertyForModal.id) {
      // Edición de inmueble existente
      await onUpdateProperty(selectedPropertyForModal.id, propertyData);
      setSuccessToast('Inmueble actualizado con éxito en el portafolio');
    } else {
      // Creación de nuevo inmueble
      await onAddProperty(propertyData);
      setSuccessToast('¡Inmueble publicado con éxito en tu catálogo web y portafolio!');
    }

    setTimeout(() => setSuccessToast(null), 4000);
    setIsNewModalOpen(false);
    setSelectedPropertyForModal(null);
  };

  const handleCloseModal = () => {
    setIsNewModalOpen(false);
    setSelectedPropertyForModal(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Toast de confirmación de publicación */}
      {successToast && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs px-5 py-3 rounded-2xl flex items-center justify-between shadow-lg animate-in slide-in-from-top-3 duration-200">
          <div className="flex items-center gap-2.5 font-bold">
            <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <span>{successToast}</span>
          </div>
          <button
            onClick={() => setSuccessToast(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Ejecutivo con logo del usuario y enlace público */}
      <div className="glass-card bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl overflow-hidden border border-slate-200 shadow-xs shrink-0 flex items-center justify-center ${
              tenant.brand_logo_url ? 'bg-white p-1' : 'bg-[#0A192F]'
            }`}
          >
            <img
              src={tenant.brand_logo_url || tenant.avatar_url}
              alt={`Logo ${tenant.name}`}
              className={`w-full h-full ${tenant.brand_logo_url ? 'object-contain' : 'object-cover'}`}
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-black tracking-tight text-[#0A192F] truncate">
                Portafolio · {tenant.name}
              </h1>
              <span className="text-[11px] font-black bg-[#FFCD00] text-[#0A192F] px-2.5 py-0.5 rounded-full shadow-xs shrink-0 tabular-nums">
                {tenantProperties.length} en cartera
              </span>
            </div>
            <p className="text-xs text-slate-500 break-words">
              {tenant.agent_name} · {tenant.location || 'Arequipa, Perú'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
          {/* Link público */}
          <div className="flex items-center justify-between gap-2 bg-slate-100/90 border border-slate-200 px-3 py-2 rounded-2xl text-xs font-mono text-slate-700 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="text-slate-400 text-[11px] shrink-0">Web:</span>
              <span className="font-bold text-blue-700 truncate">miapp.com/p/{tenant.slug}</span>
            </div>
            <button
              onClick={handleCopyPublicLink}
              className="p-1.5 hover:bg-slate-200 rounded-lg transition text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
              title="Copiar enlace"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
            {onOpenLocationsModal && (
              <button
                type="button"
                onClick={onOpenLocationsModal}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold bg-slate-100 text-[#0A192F] hover:bg-slate-200 border border-slate-200 rounded-2xl transition cursor-pointer min-h-[42px]"
                title="Agregar, modificar o eliminar ciudades y distritos"
              >
                <MapPin className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
                <span>Ubicaciones</span>
              </button>
            )}

            <button
              onClick={onNavigateToPublic}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200 rounded-2xl transition cursor-pointer min-h-[42px]"
            >
              <span>Catálogo</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </button>

            {/* Botón Principal: Agregar Nueva Propiedad */}
            <button
              onClick={handleOpenCreateModal}
              className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 text-xs font-black bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] rounded-2xl transition cursor-pointer shadow-md hover:shadow-xl min-h-[42px]"
            >
              <Plus className="w-4 h-4 stroke-[3] shrink-0" />
              <span>Agregar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="glass-card bg-white rounded-3xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por título, dirección o distrito..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A192F] focus:bg-white transition"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex items-center gap-2">
          {/* Tipo */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0A192F] capitalize cursor-pointer font-medium"
          >
            <option value="todos">Todos los tipos</option>
            <option value="departamento">Departamento</option>
            <option value="casa">Casa</option>
            <option value="terreno">Terreno</option>
            <option value="oficina">Oficina</option>
            <option value="local">Local Comercial</option>
          </select>

          {/* Distrito */}
          <select
            value={filterDistrict}
            onChange={(e) => setFilterDistrict(e.target.value)}
            className="px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0A192F] cursor-pointer font-medium"
          >
            <option value="todos">Todos los distritos</option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          {/* Estado */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0A192F] capitalize cursor-pointer font-medium"
          >
            <option value="todos">Todos los estados</option>
            <option value="activa">Activa</option>
            <option value="reservada">Reservada</option>
            <option value="vendida">Vendida</option>
          </select>
        </div>
      </div>

      {/* Grid de Propiedades */}
      {filteredProperties.length === 0 ? (
        <div className="glass-card bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Building2 className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">No se encontraron propiedades</h3>
            <p className="text-xs text-slate-500">
              No hay inmuebles que coincidan con los filtros seleccionados o tu portafolio está vacío.
            </p>
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="px-5 py-2.5 text-xs font-black text-[#0A192F] bg-[#FFCD00] hover:bg-[#E6B800] rounded-2xl transition cursor-pointer shadow-md inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Publicar primera propiedad</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {filteredProperties.map((prop) => {
            const usdRef = Math.round((prop.price_pen || 0) / 3.75);

            return (
              <div
                key={prop.id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Galería interactiva de hasta 4 fotos y badges de estado */}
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
                      <div className="flex items-center gap-1">
                        {prop.featured && (
                          <span className="bg-[#FFCD00] text-[#0A192F] text-[10px] font-black px-2 py-0.5 rounded-lg shadow-xs flex items-center gap-1">
                            <Star className="w-3 h-3 fill-[#0A192F]" />
                            Destacada
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-lg shadow-xs capitalize ${
                            prop.status === 'activa'
                              ? 'bg-emerald-600 text-white'
                              : prop.status === 'reservada'
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-700 text-white'
                          }`}
                        >
                          {prop.status}
                        </span>
                      </div>
                    }
                  />

                  {/* Detalles */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-xl font-black text-[#0A192F] tabular-nums">
                        {formatPEN(prop.price_pen)}
                      </div>
                      <div className="text-xs font-mono text-slate-500">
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

                    {/* Ficha técnica compacta */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-medium">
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
                  </div>
                </div>

                {/* Botones de acción CRUD */}
                <div className="p-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenEditModal(prop)}
                      className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-white rounded-xl transition cursor-pointer border border-transparent hover:border-slate-200"
                      title="Editar ficha del inmueble"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDuplicateProperty(prop)}
                      className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-white rounded-xl transition cursor-pointer border border-transparent hover:border-slate-200"
                      title="Duplicar como base para nueva propiedad"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        if (confirm(`¿Estás seguro de eliminar "${prop.title}" del portafolio?`)) {
                          onDeleteProperty(prop.id);
                        }
                      }}
                      className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-white rounded-xl transition cursor-pointer border border-transparent hover:border-slate-200"
                      title="Eliminar propiedad"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Selector rápido de estado */}
                    <select
                      value={prop.status}
                      onChange={(e) => onUpdateProperty(prop.id, { status: e.target.value as PropertyStatus })}
                      className="text-[11px] font-bold bg-white border border-slate-200 rounded-xl px-2.5 py-1 text-slate-700 cursor-pointer shadow-xs"
                    >
                      <option value="activa">🟢 Activa</option>
                      <option value="reservada">🟡 Reservada</option>
                      <option value="vendida">⚪ Vendida</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Integral de Publicación y Edición de Propiedad */}
      <PropertyFormModal
        isOpen={isNewModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleModalSubmit}
        initialData={selectedPropertyForModal}
        tenant={tenant}
        onOpenLocationsModal={onOpenLocationsModal}
      />
    </div>
  );
};
