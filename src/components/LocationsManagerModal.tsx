import React, { useState, useEffect, useMemo } from 'react';
import { ManagedLocation, Property, Tenant } from '../types';
import { getTenantLocations } from '../utils/locations';
import {
  MapPin,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  Building2,
  Star,
  Search,
  AlertCircle,
  CheckCircle2,
  Compass,
} from 'lucide-react';

interface LocationsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: Tenant;
  properties: Property[];
  onSave: (
    tenantId: string,
    locations: ManagedLocation[],
    options?: {
      primaryCity?: string;
      renamedDistricts?: Array<{ from: string; to: string }>;
    }
  ) => Promise<void> | void;
}

export const LocationsManagerModal: React.FC<LocationsManagerModalProps> = ({
  isOpen,
  onClose,
  tenant,
  properties,
  onSave,
}) => {
  const [locations, setLocations] = useState<ManagedLocation[]>([]);
  const [primaryCity, setPrimaryCity] = useState<string>('Arequipa, Perú');
  const [selectedCityId, setSelectedCityId] = useState<string>('');

  // Add inputs
  const [newCityName, setNewCityName] = useState('');
  const [newDistrictName, setNewDistrictName] = useState('');
  const [districtSearch, setDistrictSearch] = useState('');

  // Inline editing states
  const [editingCityId, setEditingCityId] = useState<string | null>(null);
  const [editingCityValue, setEditingCityValue] = useState('');
  const [editingDistrictIndex, setEditingDistrictIndex] = useState<number | null>(null);
  const [editingDistrictValue, setEditingDistrictValue] = useState('');

  // Confirm delete inline states
  const [confirmDeleteCityId, setConfirmDeleteCityId] = useState<string | null>(null);
  const [confirmDeleteDistrictName, setConfirmDeleteDistrictName] = useState<string | null>(null);

  // Track district renames to cascade to tenant's properties
  const [renamedDistricts, setRenamedDistricts] = useState<Array<{ from: string; to: string }>>([]);

  // Feedback & saving
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const tenantProperties = useMemo(
    () => properties.filter((p) => p.tenant_id === tenant.id),
    [properties, tenant.id]
  );

  // Count how many properties belong to each district
  const districtPropertyCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const prop of tenantProperties) {
      const key = (prop.district || '').trim().toLowerCase();
      if (key) {
        counts[key] = (counts[key] || 0) + 1;
      }
    }
    return counts;
  }, [tenantProperties]);

  useEffect(() => {
    if (isOpen) {
      const initial = getTenantLocations(tenant).map((loc) => ({
        ...loc,
        districts: [...loc.districts],
      }));
      setLocations(initial);
      const activePrimary =
        initial.find((l) => l.city.toLowerCase() === (tenant.location || '').toLowerCase())?.city ||
        tenant.location ||
        initial[0]?.city ||
        'Arequipa, Perú';
      setPrimaryCity(activePrimary);
      const initialSelected =
        initial.find((l) => l.city === activePrimary)?.id || initial[0]?.id || '';
      setSelectedCityId(initialSelected);

      setNewCityName('');
      setNewDistrictName('');
      setDistrictSearch('');
      setEditingCityId(null);
      setEditingDistrictIndex(null);
      setConfirmDeleteCityId(null);
      setConfirmDeleteDistrictName(null);
      setRenamedDistricts([]);
      setErrorMsg(null);
    }
  }, [isOpen, tenant]);

  if (!isOpen) return null;

  const selectedCity = locations.find((l) => l.id === selectedCityId) || locations[0];

  const getCityPropertyCount = (loc: ManagedLocation) => {
    return loc.districts.reduce(
      (sum, d) => sum + (districtPropertyCounts[d.trim().toLowerCase()] || 0),
      0
    );
  };

  // --- CITY HANDLERS ---
  const handleAddCity = () => {
    setErrorMsg(null);
    const trimmed = newCityName.trim();
    if (!trimmed) {
      setErrorMsg('Ingresa el nombre de la ciudad (ej: Lima, Perú).');
      return;
    }
    if (locations.some((l) => l.city.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg(`La ciudad "${trimmed}" ya existe en tu lista.`);
      return;
    }

    const newLoc: ManagedLocation = {
      id: `loc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      city: trimmed,
      districts: [],
    };
    setLocations((prev) => [...prev, newLoc]);
    setSelectedCityId(newLoc.id);
    setNewCityName('');
    setDistrictSearch('');
  };

  const handleStartEditCity = (loc: ManagedLocation) => {
    setEditingCityId(loc.id);
    setEditingCityValue(loc.city);
    setConfirmDeleteCityId(null);
    setErrorMsg(null);
  };

  const handleSaveEditCity = (locId: string) => {
    setErrorMsg(null);
    const trimmed = editingCityValue.trim();
    if (!trimmed) {
      setErrorMsg('El nombre de la ciudad no puede estar vacío.');
      return;
    }
    if (locations.some((l) => l.id !== locId && l.city.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg(`Ya existe otra ciudad llamada "${trimmed}".`);
      return;
    }

    const prevCity = locations.find((l) => l.id === locId)?.city;
    setLocations((prev) => prev.map((l) => (l.id === locId ? { ...l, city: trimmed } : l)));
    if (prevCity && primaryCity === prevCity) {
      setPrimaryCity(trimmed);
    }
    setEditingCityId(null);
  };

  const handleDeleteCity = (locId: string) => {
    setErrorMsg(null);
    if (locations.length <= 1) {
      setErrorMsg('Debes mantener al menos una ciudad configurada en tu cuenta.');
      setConfirmDeleteCityId(null);
      return;
    }

    const target = locations.find((l) => l.id === locId);
    const remaining = locations.filter((l) => l.id !== locId);
    setLocations(remaining);
    if (selectedCityId === locId && remaining[0]) {
      setSelectedCityId(remaining[0].id);
    }
    if (target && primaryCity === target.city && remaining[0]) {
      setPrimaryCity(remaining[0].city);
    }
    setConfirmDeleteCityId(null);
  };

  // --- DISTRICT HANDLERS ---
  const handleAddDistrict = () => {
    if (!selectedCity) return;
    setErrorMsg(null);
    const trimmed = newDistrictName.trim();
    if (!trimmed) {
      setErrorMsg('Ingresa el nombre del distrito.');
      return;
    }
    if (selectedCity.districts.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg(`El distrito "${trimmed}" ya existe en ${selectedCity.city}.`);
      return;
    }

    setLocations((prev) =>
      prev.map((l) =>
        l.id === selectedCity.id ? { ...l, districts: [...l.districts, trimmed] } : l
      )
    );
    setNewDistrictName('');
  };

  const handleStartEditDistrict = (index: number, currentName: string) => {
    setEditingDistrictIndex(index);
    setEditingDistrictValue(currentName);
    setConfirmDeleteDistrictName(null);
    setErrorMsg(null);
  };

  const handleSaveEditDistrict = (index: number, oldName: string) => {
    if (!selectedCity) return;
    setErrorMsg(null);
    const trimmed = editingDistrictValue.trim();
    if (!trimmed) {
      setErrorMsg('El nombre del distrito no puede estar vacío.');
      return;
    }
    if (
      selectedCity.districts.some(
        (d, idx) => idx !== index && d.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setErrorMsg(`Ya existe el distrito "${trimmed}" en ${selectedCity.city}.`);
      return;
    }

    if (trimmed !== oldName) {
      setLocations((prev) =>
        prev.map((l) =>
          l.id === selectedCity.id
            ? {
                ...l,
                districts: l.districts.map((d, idx) => (idx === index ? trimmed : d)),
              }
            : l
        )
      );
      setRenamedDistricts((prev) => {
        // Chain renames cleanly if renamed multiple times in one session
        let chained = false;
        const next = prev.map((r) => {
          if (r.to === oldName) {
            chained = true;
            return { ...r, to: trimmed };
          }
          return r;
        });
        if (!chained) next.push({ from: oldName, to: trimmed });
        return next;
      });
    }
    setEditingDistrictIndex(null);
  };

  const handleDeleteDistrict = (districtName: string) => {
    if (!selectedCity) return;
    setLocations((prev) =>
      prev.map((l) =>
        l.id === selectedCity.id
          ? {
              ...l,
              districts: l.districts.filter((d) => d !== districtName),
            }
          : l
      )
    );
    setConfirmDeleteDistrictName(null);
    setEditingDistrictIndex(null);
  };

  const handleCommitSave = async () => {
    setErrorMsg(null);
    if (locations.length === 0) {
      setErrorMsg('Debe haber al menos una ciudad registrada.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(tenant.id, locations, {
        primaryCity,
        renamedDistricts: renamedDistricts.filter((r) => r.from !== r.to),
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudieron guardar las ubicaciones.');
    } finally {
      setIsSaving(false);
    }
  };

  const totalDistrictsCount = locations.reduce((acc, l) => acc + l.districts.length, 0);
  const filteredDistricts = selectedCity
    ? selectedCity.districts
        .map((name, index) => ({ name, index }))
        .filter((item) =>
          !districtSearch.trim()
            ? true
            : item.name.toLowerCase().includes(districtSearch.trim().toLowerCase())
        )
    : [];

  return (
    <div className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-none sm:rounded-3xl max-w-4xl w-full border-0 sm:border border-slate-200 shadow-2xl overflow-hidden h-dvh sm:h-auto sm:max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#FFCD00] text-[#0A192F] flex items-center justify-center shadow-md shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-black tracking-tight text-white truncate">
                Gestionar Ubicaciones · Ciudades y Distritos
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                {tenant.agent_name} · {locations.length} ciudad(es) · {totalDistrictsCount} distrito(s)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="bg-rose-50 border-b border-rose-200 px-4 sm:px-6 py-2.5 text-rose-700 text-xs flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-rose-500 hover:text-rose-800 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Two-column Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* LEFT: CIUDADES */}
          <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#0A192F] flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#0A192F]" />
                <span>1. Ciudades ({locations.length})</span>
              </h3>
            </div>

            {/* Add City Input */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Ej: Lima, Perú o Cusco, Perú"
                value={newCityName}
                onChange={(e) => setNewCityName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCity();
                  }
                }}
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0A192F] focus:outline-none font-medium"
              />
              <button
                type="button"
                onClick={handleAddCity}
                className="px-3 py-2 bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] text-xs font-black rounded-xl transition cursor-pointer flex items-center gap-1 shrink-0 min-h-[38px]"
                title="Agregar nueva ciudad"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span className="hidden xs:inline">Agregar</span>
              </button>
            </div>

            {/* Cities List */}
            <div className="space-y-2 max-h-[300px] md:max-h-[360px] overflow-y-auto pr-0.5">
              {locations.map((loc) => {
                const isSelected = selectedCity?.id === loc.id;
                const isPrimary = primaryCity === loc.city;
                const isEditing = editingCityId === loc.id;
                const isConfirmDelete = confirmDeleteCityId === loc.id;
                const cityPropsCount = getCityPropertyCount(loc);

                return (
                  <div
                    key={loc.id}
                    className={`rounded-2xl border p-3 transition ${
                      isSelected
                        ? 'border-[#0A192F] bg-[#0A192F]/5 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingCityValue}
                          autoFocus
                          onChange={(e) => setEditingCityValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveEditCity(loc.id);
                            } else if (e.key === 'Escape') {
                              setEditingCityId(null);
                            }
                          }}
                          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-[#0A192F] rounded-lg focus:outline-none font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditCity(loc.id)}
                          className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                          title="Confirmar nombre"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCityId(null)}
                          className="p-1.5 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 cursor-pointer"
                          title="Cancelar"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCityId(loc.id);
                              setEditingDistrictIndex(null);
                              setConfirmDeleteDistrictName(null);
                            }}
                            className="flex-1 text-left min-w-0 cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-[#0A192F] truncate">
                                {loc.city}
                              </span>
                              {isPrimary && (
                                <span className="text-[10px] font-black bg-[#FFCD00] text-[#0A192F] px-1.5 py-0.5 rounded-md shrink-0">
                                  Principal
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              {loc.districts.length} distrito(s) · {cityPropsCount} inmueble(s)
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            {!isPrimary && (
                              <button
                                type="button"
                                onClick={() => setPrimaryCity(loc.city)}
                                className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                                title="Marcar como ciudad principal de la cuenta"
                              >
                                <Star className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleStartEditCity(loc)}
                              className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                              title="Modificar ciudad"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCityId(loc.id)}
                              disabled={locations.length <= 1}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                              title={
                                locations.length <= 1
                                  ? 'Debe existir al menos 1 ciudad'
                                  : 'Eliminar ciudad'
                              }
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isConfirmDelete && (
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-rose-800 font-medium">
                              ¿Eliminar "{loc.city}" y sus {loc.districts.length} distritos?
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDeleteCity(loc.id)}
                                className="px-2 py-1 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700 cursor-pointer"
                              >
                                Eliminar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCityId(null)}
                                className="px-2 py-1 bg-white text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: DISTRITOS DE LA CIUDAD SELECCIONADA */}
          <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#0A192F] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0A192F] shrink-0" />
                  <span className="truncate">
                    2. Distritos en {selectedCity?.city || 'Ciudad'}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Renombrar un distrito actualiza automáticamente las propiedades asociadas.
                </p>
              </div>
              <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                {selectedCity?.districts.length || 0} distritos
              </span>
            </div>

            {/* Add District Input */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder={`Nuevo distrito en ${selectedCity?.city || 'ciudad'}...`}
                value={newDistrictName}
                onChange={(e) => setNewDistrictName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDistrict();
                  }
                }}
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0A192F] focus:outline-none font-medium"
              />
              <button
                type="button"
                onClick={handleAddDistrict}
                className="px-3.5 py-2 bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] text-xs font-black rounded-xl transition cursor-pointer flex items-center gap-1 shrink-0 min-h-[38px] shadow-xs"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Agregar Distrito</span>
              </button>
            </div>

            {/* Search Districts */}
            {(selectedCity?.districts.length || 0) > 6 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filtrar distritos de esta ciudad..."
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A192F]"
                />
              </div>
            )}

            {/* Districts List */}
            {!selectedCity || filteredDistricts.length === 0 ? (
              <div className="flex-1 min-h-[180px] rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 flex flex-col items-center justify-center p-6 text-center text-slate-500">
                <MapPin className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-xs font-bold text-slate-700">
                  {selectedCity?.districts.length === 0
                    ? `Sin distritos registrados en ${selectedCity.city}`
                    : 'No se encontraron distritos con ese filtro'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Usa el campo superior para agregar los distritos disponibles en esta ciudad.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[290px] md:max-h-[320px] overflow-y-auto pr-0.5">
                {filteredDistricts.map(({ name, index }) => {
                  const isEditing = editingDistrictIndex === index;
                  const propCount = districtPropertyCounts[name.trim().toLowerCase()] || 0;
                  const isConfirmDelete = confirmDeleteDistrictName === name;

                  return (
                    <div
                      key={`${selectedCity.id}-${name}-${index}`}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 hover:border-slate-300 transition"
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingDistrictValue}
                            autoFocus
                            onChange={(e) => setEditingDistrictValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveEditDistrict(index, name);
                              } else if (e.key === 'Escape') {
                                setEditingDistrictIndex(null);
                              }
                            }}
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-[#0A192F] rounded-lg focus:outline-none font-bold"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditDistrict(index, name)}
                            className="px-2.5 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 cursor-pointer flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>OK</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingDistrictIndex(null)}
                            className="p-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="text-xs font-bold text-[#0A192F] truncate">
                                {name}
                              </span>
                              {propCount > 0 && (
                                <span className="text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded-md tabular-nums shrink-0">
                                  {propCount} prop.
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStartEditDistrict(index, name)}
                                className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                                title="Modificar distrito"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (propCount > 0) {
                                    setConfirmDeleteDistrictName(name);
                                  } else {
                                    handleDeleteDistrict(name);
                                  }
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                title="Eliminar distrito"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isConfirmDelete && (
                            <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="text-amber-900 font-medium">
                                Hay {propCount} propiedad(es) en "{name}". ¿Quitar de la lista?
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDistrict(name)}
                                  className="px-2 py-1 bg-rose-600 text-white font-bold rounded-md hover:bg-rose-700 cursor-pointer"
                                >
                                  Sí, quitar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteDistrictName(null)}
                                  className="px-2 py-1 bg-white text-slate-600 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
            <span className="truncate">
              Ciudad principal: <strong className="text-[#0A192F]">{primaryCity}</strong>
              {renamedDistricts.length > 0 && ` · ${renamedDistricts.length} distrito(s) renombrado(s)`}
            </span>
          </div>

          <div className="flex items-center gap-2.5 justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 sm:bg-transparent rounded-xl transition cursor-pointer min-h-[42px]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleCommitSave}
              disabled={isSaving}
              className="px-5 py-2.5 text-xs font-black bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] rounded-2xl transition cursor-pointer shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50 min-h-[44px]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#FFCD00] shrink-0" />
              <span>{isSaving ? 'Guardando...' : 'Guardar Ubicaciones'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
