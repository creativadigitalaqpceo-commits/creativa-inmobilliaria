import React, { useState, useEffect, useId } from 'react';
import { Tenant, Property, PropertyType, PropertyStatus } from '../types';
import { formatPEN } from '../utils/formatters';
import { compressImageFile, MAX_PROPERTY_PHOTOS, normalizePropertyPhotos } from '../utils/imageProcessor';
import { DEFAULT_AREQUIPA_DISTRICTS, getTenantLocations, findCityForDistrict } from '../utils/locations';
import { PropertyImageGallery } from './PropertyImageGallery';
import {
  Building2,
  MapPin,
  Bed,
  Bath,
  Maximize,
  Car,
  Sparkles,
  Check,
  X,
  Upload,
  Plus,
  Trash2,
  Star,
  DollarSign,
  Compass,
  FileText,
  Image as ImageIcon,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Eye,
  CheckCircle2,
  AlertCircle,
  Camera,
  Smartphone,
  Monitor,
  RefreshCw,
} from 'lucide-react';

// Importación de fotos de inmuebles locales de Arequipa
import propCaymaImg from '../assets/images/prop_cayma_departamento_1793163597170.jpg';
import propYanahuaraImg from '../assets/images/prop_yanahuara_casa_1793163597657.jpg';
import propCerroColoradoImg from '../assets/images/prop_cerro_colorado_residencia_1793163598104.jpg';

interface PropertyFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (propertyData: Omit<Property, 'id' | 'created_at'>) => Promise<void> | void;
  initialData?: Property | null;
  tenant: Tenant;
  onOpenLocationsModal?: () => void;
}

export const AREQUIPA_DISTRICTS = DEFAULT_AREQUIPA_DISTRICTS;

export const AREQUIPA_PHOTO_PRESETS = [
  {
    label: 'Penthouse Cayma (Campiña & Misti)',
    url: propCaymaImg,
    category: 'Cayma',
  },
  {
    label: 'Casona de Sillar Yanahuara',
    url: propYanahuaraImg,
    category: 'Yanahuara',
  },
  {
    label: 'Residencia Moderna Cerro Colorado',
    url: propCerroColoradoImg,
    category: 'Cerro Colorado',
  },
  {
    label: 'Torre Residencial Challapampa',
    url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&auto=format&fit=crop&q=80',
    category: 'Cerro Colorado',
  },
  {
    label: 'Sala & Terraza con Vista Abierta',
    url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80',
    category: 'Interior',
  },
  {
    label: 'Cocina Americana con Isla Granito',
    url: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=800&auto=format&fit=crop&q=80',
    category: 'Interior',
  },
];

const COMMON_AMENITIES = [
  'Vista al Misti y Volcanes',
  'Gas Natural Cálidda',
  'Ascensor Directo al Dpto.',
  'Terraza Privada / Balcón',
  'Parrilla / Zona BBQ',
  'Seguridad 24/7 y Cámaras',
  'Jardín / Patio Interior de Sillar',
  'Pet Friendly',
  'Cochera Techada Paralela',
  'Depósito / Cuarto de Servicio',
  'Lavandería Independiente',
  'Gimnasio o Áreas Comunes',
];

const EXCHANGE_RATE_PEN_TO_USD = 3.75;

export const PropertyFormModal: React.FC<PropertyFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  tenant,
  onOpenLocationsModal,
}) => {
  const multiUploadId = useId();
  const cameraCaptureId = useId();

  const managedLocations = getTenantLocations(tenant);

  // Navigation tabs: 'datos' | 'precio' | 'distribucion' | 'galeria' | 'amenidades'
  const [activeTab, setActiveTab] = useState<'datos' | 'precio' | 'distribucion' | 'galeria' | 'amenidades'>('datos');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showLivePreview, setShowLivePreview] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [operationType, setOperationType] = useState<'venta' | 'alquiler'>('venta');
  const [propertyType, setPropertyType] = useState<PropertyType>('departamento');
  const [selectedCity, setSelectedCity] = useState<string>(tenant.location || 'Arequipa, Perú');
  const [district, setDistrict] = useState('Cayma');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<PropertyStatus>('activa');
  const [pricePen, setPricePen] = useState<number>(650000);
  const [maintenancePen, setMaintenancePen] = useState<number>(250);
  const [bedrooms, setBedrooms] = useState<number>(3);
  const [bathrooms, setBathrooms] = useState<number>(2);
  const [parkingSpots, setParkingSpots] = useState<number>(1);
  const [areaM2, setAreaM2] = useState<number>(120);
  const [floor, setFloor] = useState<string>('Piso 3');
  const [antiquity, setAntiquity] = useState<string>('Estreno');
  const [featured, setFeatured] = useState<boolean>(true);

  // Arreglo estricto de hasta 4 fotos (Índice 0 = Portada Principal, Índices 1..3 = Galería)
  const [photos, setPhotos] = useState<string[]>([
    AREQUIPA_PHOTO_PRESETS[0].url,
    AREQUIPA_PHOTO_PRESETS[4].url,
    AREQUIPA_PHOTO_PRESETS[5].url,
  ]);
  const [activeSlotForReplacement, setActiveSlotForReplacement] = useState<number | null>(null);

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'Vista al Misti y Volcanes',
    'Seguridad 24/7 y Cámaras',
    'Gas Natural Cálidda',
  ]);
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');

  // Sincronización cuando se abre el modal o cambia initialData
  useEffect(() => {
    if (isOpen) {
      const locs = getTenantLocations(tenant);
      const defaultCityLoc =
        locs.find((l) => l.city.toLowerCase() === (tenant.location || '').toLowerCase()) || locs[0];
      const defaultDistrict = defaultCityLoc?.districts[0] || 'Cayma';

      if (initialData) {
        setTitle(initialData.title || '');
        setSlug(initialData.slug || '');
        setIsSlugManual(true);
        setOperationType(initialData.operation_type || 'venta');
        setPropertyType(initialData.property_type || 'departamento');
        const initialDist = initialData.district || defaultDistrict;
        setDistrict(initialDist);
        setSelectedCity(findCityForDistrict(locs, initialDist, defaultCityLoc?.city));
        setAddress(initialData.address || '');
        setDescription(initialData.description || '');
        setStatus(initialData.status || 'activa');
        setPricePen(initialData.price_pen || 650000);
        setMaintenancePen(initialData.maintenance_pen ?? 250);
        setBedrooms(initialData.bedrooms ?? 3);
        setBathrooms(initialData.bathrooms ?? 2);
        setParkingSpots(initialData.parking_spots ?? 1);
        setAreaM2(initialData.area_m2 || 120);
        setFloor(initialData.floor || 'Piso 3');
        setFeatured(Boolean(initialData.featured));

        const normalized = normalizePropertyPhotos(initialData.image_url, initialData.gallery_urls);
        setPhotos(normalized.length > 0 ? normalized : [AREQUIPA_PHOTO_PRESETS[0].url]);

        setSelectedAmenities(
          initialData.amenities || ['Vista al Misti y Volcanes', 'Seguridad 24/7 y Cámaras']
        );
      } else {
        setTitle('');
        setSlug('');
        setIsSlugManual(false);
        setOperationType('venta');
        setPropertyType('departamento');
        setSelectedCity(defaultCityLoc?.city || tenant.location || 'Arequipa, Perú');
        setDistrict(defaultDistrict);
        setAddress('');
        setDescription('');
        setStatus('activa');
        setPricePen(650000);
        setMaintenancePen(250);
        setBedrooms(3);
        setBathrooms(2);
        setParkingSpots(1);
        setAreaM2(120);
        setFloor('Piso 3');
        setAntiquity('Estreno');
        setFeatured(false);
        setPhotos([
          AREQUIPA_PHOTO_PRESETS[0].url,
          AREQUIPA_PHOTO_PRESETS[4].url,
          AREQUIPA_PHOTO_PRESETS[5].url,
        ]);
        setSelectedAmenities([
          'Vista al Misti y Volcanes',
          'Seguridad 24/7 y Cámaras',
          'Gas Natural Cálidda',
        ]);
      }
      setActiveTab('datos');
      setValidationError(null);
      setPhotoFeedback(null);
      setActiveSlotForReplacement(null);
      setMobilePreviewOpen(false);
    }
  }, [isOpen, initialData]);

  // Generador automático de slug
  useEffect(() => {
    if (!isSlugManual && title) {
      const generated = title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      setSlug(generated);
    }
  }, [title, isSlugManual]);

  if (!isOpen) return null;

  const mainImageUrl = photos[0] || AREQUIPA_PHOTO_PRESETS[0].url;
  const remainingSlots = MAX_PROPERTY_PHOTOS - photos.length;

  // Cálculos financieros
  const priceUSD = Math.round(pricePen / EXCHANGE_RATE_PEN_TO_USD);
  const pricePerM2 = areaM2 > 0 ? Math.round(pricePen / areaM2) : 0;
  const pricePerM2USD = areaM2 > 0 ? Math.round(priceUSD / areaM2) : 0;

  // Toggle amenidad
  const handleToggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  // Procesar múltiples archivos desde PC o Móvil (con compresión Canvas automática)
  const processUploadedFiles = async (fileList: FileList | File[], targetSlotIndex?: number) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setValidationError(null);
    setPhotoFeedback(null);
    setIsProcessingPhotos(true);

    try {
      // Si se especificó un slot concreto (reemplazar o llenar slot específico)
      if (targetSlotIndex !== undefined && targetSlotIndex >= 0 && targetSlotIndex < MAX_PROPERTY_PHOTOS) {
        const compressed = await compressImageFile(files[0]);
        setPhotos((prev) => {
          const next = [...prev];
          if (targetSlotIndex < next.length) {
            next[targetSlotIndex] = compressed;
          } else {
            next.push(compressed);
          }
          return next.slice(0, MAX_PROPERTY_PHOTOS);
        });
        setPhotoFeedback(`Foto ${targetSlotIndex + 1} cargada y optimizada correctamente.`);
        setActiveSlotForReplacement(null);
        return;
      }

      // Carga múltiple llenando espacios disponibles hasta 4 fotos
      const availableCount = MAX_PROPERTY_PHOTOS - photos.length;
      if (availableCount <= 0) {
        setPhotoFeedback(
          'Ya tienes las 4 fotos máximas por propiedad. Elimina o reemplaza un recuadro para subir una nueva.'
        );
        return;
      }

      const filesToProcess = files.slice(0, availableCount);
      const compressedList: string[] = [];
      for (const file of filesToProcess) {
        const compressed = await compressImageFile(file);
        compressedList.push(compressed);
      }

      setPhotos((prev) => [...prev, ...compressedList].slice(0, MAX_PROPERTY_PHOTOS));

      if (files.length > availableCount) {
        setPhotoFeedback(
          `Se agregaron ${compressedList.length} foto(s). El límite máximo es de 4 fotos por propiedad.`
        );
      } else {
        setPhotoFeedback(
          `${compressedList.length} foto(s) optimizada(s) y guardada(s) desde tu dispositivo.`
        );
      }
    } catch (err: any) {
      setValidationError(err?.message || 'No se pudo procesar una de las imágenes seleccionadas.');
    } finally {
      setIsProcessingPhotos(false);
    }
  };

  const handleMultiFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processUploadedFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleSlotFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slotIndex: number
  ) => {
    if (e.target.files && e.target.files.length > 0) {
      await processUploadedFiles(e.target.files, slotIndex);
      e.target.value = '';
    }
  };

  const handleDropFiles = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processUploadedFiles(e.dataTransfer.files);
    }
  };

  // Agregar foto desde URL o preset respetando el límite de 4 fotos
  const handleAddOrAssignPhotoUrl = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;

    setValidationError(null);
    setPhotoFeedback(null);

    if (activeSlotForReplacement !== null) {
      setPhotos((prev) => {
        const next = [...prev];
        if (activeSlotForReplacement < next.length) {
          next[activeSlotForReplacement] = trimmed;
        } else if (next.length < MAX_PROPERTY_PHOTOS) {
          next.push(trimmed);
        }
        return next.slice(0, MAX_PROPERTY_PHOTOS);
      });
      setPhotoFeedback(`Foto asignada al espacio #${activeSlotForReplacement + 1}.`);
      setActiveSlotForReplacement(null);
      setCustomPhotoUrl('');
      return;
    }

    if (photos.includes(trimmed)) {
      // Si ya existe, moverla como portada si el usuario hace clic
      setPhotos((prev) => [trimmed, ...prev.filter((u) => u !== trimmed)].slice(0, MAX_PROPERTY_PHOTOS));
      setPhotoFeedback('Esta foto ya estaba en la galería y se movió como Portada Principal.');
      setCustomPhotoUrl('');
      return;
    }

    if (photos.length >= MAX_PROPERTY_PHOTOS) {
      // Reemplaza la última o pide seleccionar slot
      setPhotos((prev) => [trimmed, ...prev.slice(0, MAX_PROPERTY_PHOTOS - 1)]);
      setPhotoFeedback('Se actualizó la Portada Principal (máximo 4 fotos por propiedad).');
      setCustomPhotoUrl('');
      return;
    }

    setPhotos((prev) => [...prev, trimmed].slice(0, MAX_PROPERTY_PHOTOS));
    setCustomPhotoUrl('');
    setPhotoFeedback('Foto añadida correctamente.');
  };

  const handleRemovePhotoAt = (indexToRemove: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setPhotoFeedback(null);
  };

  const handleMakePrimaryPhoto = (index: number) => {
    if (index === 0 || index >= photos.length) return;
    setPhotos((prev) => {
      const chosen = prev[index];
      return [chosen, ...prev.filter((_, idx) => idx !== index)];
    });
    setPhotoFeedback('Foto marcada como Portada Principal (#1).');
  };

  // Asistente de Redacción Comercial
  const handleAutoGenerateDescription = () => {
    const cityLabel = selectedCity || tenant.location || 'Arequipa, Perú';
    const amenidadesTexto =
      selectedAmenities.length > 0
        ? `Cuenta con exclusivas amenidades como: ${selectedAmenities.join(', ')}.`
        : 'Ubicación privilegiada con excelente conectividad y clima templado.';

    const textoGenerado = `Hermoso ${propertyType} en ${
      operationType === 'venta' ? 'venta' : 'alquiler'
    } ubicado en la prestigiosa zona de ${district}, ${cityLabel} (${
      address || 'zona residencial exclusiva'
    }). 

La propiedad dispone de ${areaM2} m² de área distribuida eficientemente con ${bedrooms} dormitorios luminosos, ${bathrooms} baños completos y ${
      parkingSpots > 0 ? `${parkingSpots} cochera(s) independiente(s)` : 'fácil acceso a parqueo'
    }. Situado en ${floor}, con acabados de primera calidad, excelente iluminación natural y ventilación cruzada.

${amenidadesTexto}

Ideal para familias o inversionistas que buscan alta plusvalía en ${cityLabel}. Documentación 100% en regla e independizada en Registros Públicos (Sunarp), apta para crédito hipotecario con cualquier entidad bancaria. ¡Agenda tu visita guiada hoy mismo!`;

    setDescription(textoGenerado.trim());
  };

  // Envío y validación del formulario
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!title.trim() || title.trim().length < 5) {
      setActiveTab('datos');
      setValidationError('Por favor ingresa un título descriptivo de al menos 5 caracteres.');
      return;
    }

    if (!address.trim()) {
      setActiveTab('datos');
      setValidationError('Por favor ingresa la dirección o referencia del inmueble en Arequipa.');
      return;
    }

    if (!pricePen || pricePen <= 0) {
      setActiveTab('precio');
      setValidationError('Por favor ingresa un precio válido en Soles (PEN mayor a 0).');
      return;
    }

    if (!areaM2 || areaM2 <= 0) {
      setActiveTab('distribucion');
      setValidationError('Por favor ingresa un área construida válida en m² (mayor a 0).');
      return;
    }

    if (photos.length === 0) {
      setActiveTab('galeria');
      setValidationError('Por favor sube o selecciona al menos 1 fotografía (máximo 4 fotos por propiedad).');
      return;
    }

    const cleanSlug =
      slug.trim() ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    setIsSubmitting(true);
    try {
      const normalizedPhotos = photos.slice(0, MAX_PROPERTY_PHOTOS);

      await onSubmit({
        tenant_id: tenant.id,
        title: title.trim(),
        slug: cleanSlug,
        description: description.trim() || `Excelente ${propertyType} en ${district}, ${selectedCity || tenant.location}.`,
        property_type: propertyType,
        status: status,
        price_pen: Number(pricePen),
        currency: 'PEN',
        bedrooms: Number(bedrooms) || 0,
        bathrooms: Number(bathrooms) || 0,
        area_m2: Number(areaM2) || 0,
        district: district.trim() || 'Centro',
        address: address.trim(),
        image_url: normalizedPhotos[0],
        gallery_urls: normalizedPhotos,
        featured: featured,
        parking_spots: Number(parkingSpots) || 0,
        floor: floor,
        maintenance_pen: Number(maintenancePen) || 0,
        operation_type: operationType,
        amenities: selectedAmenities,
      });

      onClose();
    } catch (err: any) {
      console.error('Error al guardar propiedad:', err);
      setValidationError(
        err?.message || 'Ocurrió un error al guardar la propiedad. Por favor intenta de nuevo.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-none sm:rounded-3xl max-w-5xl w-full border-0 sm:border border-slate-200/90 shadow-2xl overflow-hidden h-dvh sm:h-auto sm:max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header Modal */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4.5 bg-slate-900 text-white flex items-center justify-between gap-2 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#FFCD00] text-[#0A192F] flex items-center justify-center font-bold shadow-md shrink-0">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#0A192F]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-lg font-black tracking-tight text-white truncate">
                  {initialData?.id ? 'Editar Propiedad' : 'Publicar Propiedad'}
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#FFCD00] text-[#0A192F] px-2 py-0.5 rounded-md shrink-0 max-w-[140px] truncate">
                  {selectedCity || tenant.location}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                Cuenta: <span className="text-[#FFCD00] font-semibold">{tenant.agent_name}</span> · Máx. 4 fotos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Toggle vista previa en móvil */}
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(!mobilePreviewOpen)}
              className={`lg:hidden flex items-center gap-1 px-2.5 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer min-h-[40px] ${
                mobilePreviewOpen
                  ? 'bg-[#FFCD00] text-[#0A192F]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{mobilePreviewOpen ? 'Editar' : 'Previa'}</span>
            </button>

            {/* Toggle vista previa en desktop */}
            <button
              type="button"
              onClick={() => setShowLivePreview(!showLivePreview)}
              className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                showLivePreview
                  ? 'bg-white/15 text-[#FFCD00]'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showLivePreview ? 'Ocultar Previa' : 'Ver Previa'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
              title="Cerrar ventana"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mensaje de error de validación */}
        {validationError && (
          <div className="bg-red-50 border-b border-red-200 px-4 sm:px-6 py-3 text-red-700 text-xs flex items-center justify-between gap-2 shrink-0 animate-in fade-in">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-red-500 hover:text-red-800 p-1 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Barra de Pestañas / Tabs (100% scrollable en móvil) */}
        {!mobilePreviewOpen && (
          <div className="px-3 sm:px-6 pt-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1 overflow-x-auto scrollbar-none shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('datos')}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer min-h-[42px] ${
                activeTab === 'datos'
                  ? 'border-[#0A192F] text-[#0A192F] bg-white rounded-t-xl shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Compass className="w-4 h-4 text-[#FFCD00] shrink-0" />
              <span>1. Datos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('precio')}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer min-h-[42px] ${
                activeTab === 'precio'
                  ? 'border-[#0A192F] text-[#0A192F] bg-white rounded-t-xl shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>2. Precio</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('distribucion')}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer min-h-[42px] ${
                activeTab === 'distribucion'
                  ? 'border-[#0A192F] text-[#0A192F] bg-white rounded-t-xl shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Maximize className="w-4 h-4 text-blue-600 shrink-0" />
              <span>3. Medidas</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('galeria')}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer min-h-[42px] ${
                activeTab === 'galeria'
                  ? 'border-[#0A192F] text-[#0A192F] bg-white rounded-t-xl shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="w-4 h-4 text-amber-500 shrink-0" />
              <span>4. Fotos ({photos.length}/4)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('amenidades')}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer min-h-[42px] ${
                activeTab === 'amenidades'
                  ? 'border-[#0A192F] text-[#0A192F] bg-white rounded-t-xl shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
              <span>5. Amenidades</span>
            </button>
          </div>
        )}

        {/* Cuerpo del Formulario + Live Preview */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 bg-slate-50/50">
          {/* Columna Principal: Contenido del Formulario */}
          <div
            className={`${
              mobilePreviewOpen ? 'hidden lg:block' : 'block'
            } ${showLivePreview ? 'lg:col-span-7' : 'lg:col-span-12 max-w-3xl mx-auto w-full'} space-y-4 sm:space-y-5 min-w-0`}
          >
            {/* TAB 1: DATOS & UBICACIÓN */}
            {activeTab === 'datos' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[#0A192F]" />
                    <span>Identificación del Inmueble</span>
                  </h3>

                  {/* Operación y Tipo */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 block">
                        Tipo de Operación
                      </label>
                      <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setOperationType('venta')}
                          className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                            operationType === 'venta'
                              ? 'bg-[#0A192F] text-[#FFCD00] shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          En Venta
                        </button>
                        <button
                          type="button"
                          onClick={() => setOperationType('alquiler')}
                          className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                            operationType === 'alquiler'
                              ? 'bg-[#0A192F] text-[#FFCD00] shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          En Alquiler
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 block">
                        Tipo de Inmueble
                      </label>
                      <select
                        value={propertyType}
                        onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                        className="w-full px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-[#0A192F] focus:outline-none capitalize"
                      >
                        <option value="departamento">🏢 Departamento</option>
                        <option value="casa">🏡 Casa Residencial</option>
                        <option value="terreno">📐 Terreno / Lote</option>
                        <option value="oficina">💼 Oficina Corporativa</option>
                        <option value="local">🏪 Local Comercial</option>
                      </select>
                    </div>
                  </div>

                  {/* Título */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-700">
                        Título Comercial <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {title.length}/100
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Penthouse con Terraza Privada y Vista al Misti en Cayma"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0A192F] focus:outline-none transition font-medium"
                    />
                  </div>

                  {/* Slug / Enlace público */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-700">
                        Slug URL de la propiedad
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsSlugManual(!isSlugManual)}
                        className="text-[11px] text-blue-600 hover:underline cursor-pointer shrink-0"
                      >
                        {isSlugManual ? 'Autogenerar' : 'Editar manual'}
                      </button>
                    </div>
                    <div className="flex items-center gap-1 px-3 py-2.5 bg-slate-100 rounded-xl border border-slate-200 text-xs font-mono text-slate-600 overflow-hidden min-w-0">
                      <span className="text-slate-400 select-none truncate max-w-[140px] sm:max-w-none shrink-0">
                        miapp.com/p/{tenant.slug}/
                      </span>
                      <input
                        type="text"
                        disabled={!isSlugManual}
                        value={slug}
                        onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                        className="bg-transparent flex-1 min-w-0 text-slate-900 font-bold focus:outline-none disabled:cursor-not-allowed"
                        placeholder="penthouse-cayma-misti"
                      />
                    </div>
                  </div>
                </div>

                {/* Ubicación: Ciudad y Distrito Dinámicos */}
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#0A192F]" />
                      <span>Ubicación del Inmueble</span>
                    </h3>

                    {onOpenLocationsModal && (
                      <button
                        type="button"
                        onClick={onOpenLocationsModal}
                        className="px-2.5 py-1.5 text-[11px] font-bold bg-[#FFCD00]/25 hover:bg-[#FFCD00] text-[#0A192F] border border-[#FFCD00]/60 rounded-xl transition cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3 stroke-[3]" />
                        <span>Gestionar Ciudades / Distritos</span>
                      </button>
                    )}
                  </div>

                  {(() => {
                    const activeCityObj =
                      managedLocations.find((l) => l.city === selectedCity) || managedLocations[0];
                    const cityDistricts = activeCityObj?.districts || [];
                    const districtOptions =
                      district && !cityDistricts.includes(district)
                        ? [district, ...cityDistricts]
                        : cityDistricts;

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 block">
                            Ciudad <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={activeCityObj?.city || selectedCity}
                            onChange={(e) => {
                              const nextCityName = e.target.value;
                              setSelectedCity(nextCityName);
                              const cityObj = managedLocations.find((l) => l.city === nextCityName);
                              if (cityObj && cityObj.districts.length > 0) {
                                if (!cityObj.districts.includes(district)) {
                                  setDistrict(cityObj.districts[0]);
                                }
                              }
                            }}
                            className="w-full px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-[#0A192F] focus:outline-none"
                          >
                            {managedLocations.map((loc) => (
                              <option key={loc.id} value={loc.city}>
                                {loc.city} ({loc.districts.length})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 block">
                            Distrito <span className="text-red-500">*</span>
                          </label>
                          {districtOptions.length > 0 ? (
                            <select
                              value={district}
                              onChange={(e) => setDistrict(e.target.value)}
                              className="w-full px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-[#0A192F] focus:outline-none"
                            >
                              {districtOptions.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              required
                              placeholder="Escribe el distrito..."
                              value={district}
                              onChange={(e) => setDistrict(e.target.value)}
                              className="w-full px-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0A192F] focus:outline-none"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Dirección exacta o Calle <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Av. Cayma 620, Torre Cayma"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0A192F] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PRECIO & FINANZAS */}
            {activeTab === 'precio' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    <span>Precio de Publicación e Indicadores</span>
                  </h3>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Precio Oficial en Soles (PEN S/.) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">
                        S/.
                      </span>
                      <input
                        type="number"
                        required
                        min={1}
                        step={1000}
                        value={pricePen}
                        onChange={(e) => setPricePen(Number(e.target.value))}
                        className="w-full pl-12 pr-4 py-2.5 text-base font-black text-[#0A192F] bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0A192F] focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Resumen Financiero Dinámico */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 sm:p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Referencia USD ($)</span>
                      <span className="text-sm font-black text-slate-800 tabular-nums">
                        ${priceUSD.toLocaleString('en-US')}
                      </span>
                      <span className="text-[10px] text-slate-400 block">TC: S/. 3.75</span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-500 block">Precio por m² (PEN)</span>
                      <span className="text-sm font-black text-emerald-700 tabular-nums">
                        S/. {pricePerM2.toLocaleString('es-PE')} / m²
                      </span>
                      <span className="text-[10px] text-slate-400 block">${pricePerM2USD} USD/m²</span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-500 block">Mantenimiento aprox.</span>
                      <span className="text-sm font-bold text-slate-800 tabular-nums">
                        S/. {maintenancePen} / mes
                      </span>
                      <span className="text-[10px] text-slate-400 block">Condominio / Vigilancia</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Cuota de Mantenimiento Estimada Mensual (S/.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={maintenancePen}
                      onChange={(e) => setMaintenancePen(Number(e.target.value))}
                      className="w-full px-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white tabular-nums"
                      placeholder="Ej: 250"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: MEDIDAS & DISTRIBUCIÓN */}
            {activeTab === 'distribucion' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Maximize className="w-4 h-4 text-blue-600" />
                    <span>Dimensiones y Ambientes</span>
                  </h3>

                  {/* Área m2 y Piso */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 block">
                        Área Construida Total (m²) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          required
                          min={1}
                          value={areaM2}
                          onChange={(e) => setAreaM2(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white font-bold tabular-nums"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                          m²
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 block">
                        Piso o Nivel del Inmueble
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Piso 4, Penthouse Dúplex"
                        value={floor}
                        onChange={(e) => setFloor(e.target.value)}
                        className="w-full px-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Ambientes: Dorms, Baños, Cocheras (100% responsive en 320px+) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {/* Dormitorios */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex sm:flex-col items-center justify-between sm:justify-center gap-2">
                      <span className="text-xs sm:text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <Bed className="w-4 h-4 text-slate-500" />
                        Dormitorios
                      </span>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setBedrooms(Math.max(0, bedrooms - 1))}
                          className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white border border-slate-300 font-bold text-sm flex items-center justify-center cursor-pointer hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span className="font-bold text-sm text-[#0A192F] tabular-nums w-5 text-center">
                          {bedrooms}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBedrooms(bedrooms + 1)}
                          className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white border border-slate-300 font-bold text-sm flex items-center justify-center cursor-pointer hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Baños */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex sm:flex-col items-center justify-between sm:justify-center gap-2">
                      <span className="text-xs sm:text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <Bath className="w-4 h-4 text-slate-500" />
                        Baños
                      </span>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setBathrooms(Math.max(0, bathrooms - 1))}
                          className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white border border-slate-300 font-bold text-sm flex items-center justify-center cursor-pointer hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span className="font-bold text-sm text-[#0A192F] tabular-nums w-5 text-center">
                          {bathrooms}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBathrooms(bathrooms + 1)}
                          className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white border border-slate-300 font-bold text-sm flex items-center justify-center cursor-pointer hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Cocheras */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex sm:flex-col items-center justify-between sm:justify-center gap-2">
                      <span className="text-xs sm:text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <Car className="w-4 h-4 text-slate-500" />
                        Cocheras
                      </span>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setParkingSpots(Math.max(0, parkingSpots - 1))}
                          className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white border border-slate-300 font-bold text-sm flex items-center justify-center cursor-pointer hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span className="font-bold text-sm text-[#0A192F] tabular-nums w-5 text-center">
                          {parkingSpots}
                        </span>
                        <button
                          type="button"
                          onClick={() => setParkingSpots(parkingSpots + 1)}
                          className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white border border-slate-300 font-bold text-sm flex items-center justify-center cursor-pointer hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Antigüedad */}
                  <div className="space-y-1.5 pt-2">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Antigüedad / Estado de Conservación
                    </label>
                    <select
                      value={antiquity}
                      onChange={(e) => setAntiquity(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-[#0A192F]"
                    >
                      <option value="Estreno">✨ A Estrenar (0 años)</option>
                      <option value="En Construcción">🏗️ En Construcción / Preventa</option>
                      <option value="1 a 5 años">🏢 1 a 5 años de antigüedad</option>
                      <option value="5 a 10 años">🏡 5 a 10 años</option>
                      <option value="Remodelado">🔨 Totalmente Remodelado</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: FOTOS & GALERÍA (ESTRICTA DE 4 FOTOS DESDE PC O MÓVIL) */}
            {activeTab === 'galeria' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-amber-500" />
                        <span>Galería Fotográfica (Máximo 4 Fotos)</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Sube hasta 4 fotos desde tu computadora (PC) o desde la galería/cámara de tu móvil.
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-black px-2.5 py-1 rounded-lg border ${
                        photos.length === MAX_PROPERTY_PHOTOS
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-[#FFCD00]/20 text-[#0A192F] border-[#FFCD00]/40'
                      }`}
                    >
                      {photos.length} / {MAX_PROPERTY_PHOTOS} fotos
                    </span>
                  </div>

                  {/* Zona de Carga PC y Móvil (Drag & Drop + Selector PC/Galería + Cámara Móvil) */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingOver(true);
                    }}
                    onDragLeave={() => setIsDraggingOver(false)}
                    onDrop={handleDropFiles}
                    className={`rounded-2xl border-2 border-dashed p-4 transition-all ${
                      isDraggingOver
                        ? 'border-[#FFCD00] bg-[#FFCD00]/10'
                        : 'border-slate-300 bg-slate-50/70'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      <div className="space-y-1 text-center sm:text-left">
                        <div className="text-xs font-bold text-[#0A192F] flex items-center justify-center sm:justify-start gap-2">
                          <Monitor className="w-4 h-4 text-blue-600 shrink-0" />
                          <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Subir desde PC o Celular</span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {remainingSlots > 0
                            ? `Arrastra hasta ${remainingSlots} foto(s) aquí o elige desde tu dispositivo (optimización automática).`
                            : 'Cupo completo (4/4 fotos). Elimina o reemplaza una foto abajo para cambiarla.'}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex items-center gap-2 shrink-0">
                        {/* Botón PC / Galería del Móvil (múltiple) */}
                        <label
                          htmlFor={multiUploadId}
                          className={`flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-black rounded-xl transition shadow-xs min-h-[44px] ${
                            remainingSlots > 0 && !isProcessingPhotos
                              ? 'bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] cursor-pointer'
                              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <Upload className="w-4 h-4 shrink-0" />
                          <span>PC / Galería</span>
                        </label>
                        <input
                          id={multiUploadId}
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={remainingSlots <= 0 || isProcessingPhotos}
                          onChange={handleMultiFileInputChange}
                          className="hidden"
                        />

                        {/* Botón Cámara directa para Móvil */}
                        <label
                          htmlFor={cameraCaptureId}
                          className={`flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-black rounded-xl transition shadow-xs min-h-[44px] ${
                            remainingSlots > 0 && !isProcessingPhotos
                              ? 'bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] cursor-pointer'
                              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <Camera className="w-4 h-4 shrink-0" />
                          <span>Cámara Móvil</span>
                        </label>
                        <input
                          id={cameraCaptureId}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          disabled={remainingSlots <= 0 || isProcessingPhotos}
                          onChange={handleMultiFileInputChange}
                          className="hidden"
                        />
                      </div>
                    </div>

                    {isProcessingPhotos && (
                      <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-center gap-2 text-xs font-bold text-[#0A192F]">
                        <div className="w-4 h-4 border-2 border-[#0A192F]/30 border-t-[#0A192F] rounded-full animate-spin" />
                        <span>Comprimiendo y optimizando foto para guardado rápido...</span>
                      </div>
                    )}

                    {photoFeedback && !isProcessingPhotos && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200 text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{photoFeedback}</span>
                      </div>
                    )}
                  </div>

                  {/* Cuadrícula de los 4 Espacios de Fotos (Slot 1 Portada + Slots 2, 3, 4) */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      Las 4 Fotografías de la Propiedad:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {Array.from({ length: MAX_PROPERTY_PHOTOS }).map((_, slotIdx) => {
                        const photoUrl = photos[slotIdx];
                        const isPrimary = slotIdx === 0;
                        const slotInputId = `slot-upload-${multiUploadId}-${slotIdx}`;
                        const slotCamId = `slot-cam-${multiUploadId}-${slotIdx}`;
                        const isSelectedSlot = activeSlotForReplacement === slotIdx;

                        return (
                          <div
                            key={slotIdx}
                            className={`rounded-2xl border-2 overflow-hidden transition bg-slate-50 flex flex-col ${
                              isSelectedSlot
                                ? 'border-blue-600 ring-2 ring-blue-500/20'
                                : isPrimary && photoUrl
                                ? 'border-[#0A192F] shadow-sm'
                                : 'border-slate-200'
                            }`}
                          >
                            {/* Header del Slot */}
                            <div className="px-3 py-1.5 bg-white border-b border-slate-200 flex items-center justify-between text-[11px]">
                              <span className="font-black text-[#0A192F] flex items-center gap-1">
                                {isPrimary ? (
                                  <>
                                    <Star className="w-3.5 h-3.5 fill-[#FFCD00] text-[#FFCD00]" />
                                    <span>Foto 1 · Portada Principal</span>
                                  </>
                                ) : (
                                  <span>Foto {slotIdx + 1} · Galería</span>
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveSlotForReplacement(isSelectedSlot ? null : slotIdx)
                                }
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md cursor-pointer ${
                                  isSelectedSlot
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {isSelectedSlot ? 'Seleccionado' : 'Elegir preset'}
                              </button>
                            </div>

                            {photoUrl ? (
                              <>
                                <div className="relative aspect-16/10 bg-slate-900 overflow-hidden">
                                  <img
                                    src={photoUrl}
                                    alt={`Foto ${slotIdx + 1}`}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                                {/* Controles táctiles siempre visibles (100% mobile friendly) */}
                                <div className="p-2 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <label
                                      htmlFor={slotInputId}
                                      className="px-2.5 py-1.5 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg cursor-pointer flex items-center gap-1 min-h-[34px]"
                                      title="Cambiar foto desde PC o galería"
                                    >
                                      <RefreshCw className="w-3 h-3" />
                                      <span>Cambiar</span>
                                    </label>
                                    <input
                                      id={slotInputId}
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => handleSlotFileChange(e, slotIdx)}
                                      className="hidden"
                                    />

                                    <label
                                      htmlFor={slotCamId}
                                      className="px-2.5 py-1.5 text-[11px] font-bold bg-[#FFCD00]/25 hover:bg-[#FFCD00]/45 text-[#0A192F] rounded-lg cursor-pointer flex items-center gap-1 min-h-[34px]"
                                      title="Tomar foto nueva con cámara móvil"
                                    >
                                      <Camera className="w-3 h-3" />
                                      <span className="sm:hidden">Cámara</span>
                                    </label>
                                    <input
                                      id={slotCamId}
                                      type="file"
                                      accept="image/*"
                                      capture="environment"
                                      onChange={(e) => handleSlotFileChange(e, slotIdx)}
                                      className="hidden"
                                    />
                                  </div>

                                  <div className="flex items-center gap-1">
                                    {!isPrimary && (
                                      <button
                                        type="button"
                                        onClick={() => handleMakePrimaryPhoto(slotIdx)}
                                        className="px-2 py-1.5 text-[11px] font-bold bg-[#0A192F] text-[#FFCD00] rounded-lg cursor-pointer flex items-center gap-1 min-h-[34px]"
                                        title="Usar como Foto 1 (Portada)"
                                      >
                                        <Star className="w-3 h-3" />
                                        <span>Portada</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleRemovePhotoAt(slotIdx)}
                                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer min-h-[34px] min-w-[34px] flex items-center justify-center"
                                      title="Eliminar esta foto"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </>
                            ) : (
                              <div className="aspect-16/10 p-3 flex flex-col items-center justify-center gap-2 text-center bg-slate-50">
                                <ImageIcon className="w-6 h-6 text-slate-300" />
                                <span className="text-[11px] font-medium text-slate-500">
                                  Espacio {slotIdx + 1} disponible
                                </span>
                                <div className="flex items-center gap-2">
                                  <label
                                    htmlFor={slotInputId}
                                    className="px-3 py-1.5 text-[11px] font-bold bg-white border border-slate-300 hover:border-[#0A192F] text-slate-800 rounded-lg cursor-pointer flex items-center gap-1 shadow-2xs min-h-[36px]"
                                  >
                                    <Upload className="w-3 h-3" />
                                    <span>Subir</span>
                                  </label>
                                  <input
                                    id={slotInputId}
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleSlotFileChange(e, slotIdx)}
                                    className="hidden"
                                  />

                                  <label
                                    htmlFor={slotCamId}
                                    className="px-3 py-1.5 text-[11px] font-bold bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-lg cursor-pointer flex items-center gap-1 shadow-2xs min-h-[36px]"
                                  >
                                    <Camera className="w-3 h-3" />
                                    <span>Cámara</span>
                                  </label>
                                  <input
                                    id={slotCamId}
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    onChange={(e) => handleSlotFileChange(e, slotIdx)}
                                    className="hidden"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Input manual URL */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      O agregar imagen por URL directa:
                    </label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        placeholder="https://... (se asignará al siguiente espacio o al seleccionado)"
                        value={customPhotoUrl}
                        onChange={(e) => setCustomPhotoUrl(e.target.value)}
                        className="flex-1 min-w-0 px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddOrAssignPhotoUrl(customPhotoUrl)}
                        disabled={!customPhotoUrl.trim()}
                        className="px-4 py-2.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white rounded-xl transition cursor-pointer shrink-0 min-h-[42px]"
                      >
                        Añadir URL
                      </button>
                    </div>
                  </div>

                  {/* Presets de Inmuebles en Arequipa */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="text-xs font-bold text-slate-700 block">
                      Presets Fotográficos de Arequipa{' '}
                      {activeSlotForReplacement !== null && (
                        <span className="text-blue-600 font-bold">
                          (Asignando a Foto #{activeSlotForReplacement + 1})
                        </span>
                      )}
                      :
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {AREQUIPA_PHOTO_PRESETS.map((preset) => {
                        const isInPhotos = photos.includes(preset.url);
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => handleAddOrAssignPhotoUrl(preset.url)}
                            className={`relative aspect-4/3 rounded-xl overflow-hidden border-2 transition cursor-pointer text-left group ${
                              isInPhotos
                                ? 'border-[#FFCD00] ring-2 ring-[#FFCD00]/30 shadow-md'
                                : 'border-slate-200 opacity-85 hover:opacity-100 hover:border-slate-400'
                            }`}
                          >
                            <img
                              src={preset.url}
                              alt={preset.label}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                            <span className="absolute bottom-1.5 left-1.5 right-1.5 text-white text-[10px] font-semibold leading-tight line-clamp-2">
                              {preset.label}
                            </span>
                            {isInPhotos && (
                              <div className="absolute top-1.5 right-1.5 bg-[#FFCD00] text-[#0A192F] p-0.5 rounded-full shadow-xs">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: AMENIDADES & REDACCIÓN */}
            {activeTab === 'amenidades' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Amenidades de Arequipa */}
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-600" />
                      <span>Amenidades y Atributos</span>
                    </h3>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {selectedAmenities.length} selec.
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {COMMON_AMENITIES.map((amenity) => {
                      const isSelected = selectedAmenities.includes(amenity);
                      return (
                        <button
                          key={amenity}
                          type="button"
                          onClick={() => handleToggleAmenity(amenity)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-[#0A192F] text-[#FFCD00] shadow-xs ring-1 ring-[#FFCD00]/50'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                          }`}
                        >
                          {isSelected ? (
                            <Check className="w-3.5 h-3.5 text-[#FFCD00]" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          <span>{amenity}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Redacción Comercial */}
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-700" />
                      <span>Descripción Comercial</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleAutoGenerateDescription}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-[11px] font-bold transition cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      <span>Autocompletar Ficha</span>
                    </button>
                  </div>

                  <textarea
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe los acabados, la vista al Misti, la cocina, iluminación, estado de la partida registral en Sunarp..."
                    className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0A192F] focus:outline-none leading-relaxed"
                  />
                </div>

                {/* Visibilidad & Estado */}
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="w-4 h-4 rounded text-[#0A192F] focus:ring-[#FFCD00]"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-[#FFCD00] text-[#FFCD00]" />
                        Destacar en portada del catálogo
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        Aparecerá en el catálogo principal de tu página web
                      </span>
                    </div>
                  </label>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700">Estado:</span>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                      className="text-xs font-bold px-3 py-2 rounded-xl border border-slate-200 bg-white cursor-pointer"
                    >
                      <option value="activa">🟢 Activa (Disponible)</option>
                      <option value="reservada">🟡 Reservada</option>
                      <option value="vendida">⚪ Vendida</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Columna Derecha: Vista Previa en Vivo (Live Card Preview con Carrusel de 4 fotos) */}
          {(showLivePreview || mobilePreviewOpen) && (
            <div
              className={`${
                mobilePreviewOpen ? 'block' : 'hidden lg:block'
              } lg:col-span-5 space-y-4 min-w-0`}
            >
              <div className="lg:sticky lg:top-2 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-[#0A192F]" />
                    <span>Vista Previa en Vivo</span>
                  </span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                    {photos.length} / 4 Fotos
                  </span>
                </div>

                {/* Tarjeta Simulación */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col justify-between group">
                  <div>
                    <PropertyImageGallery
                      imageUrl={mainImageUrl}
                      galleryUrls={photos}
                      title={title || 'Previa del inmueble'}
                      showThumbnails={true}
                      topLeftOverlay={
                        <span className="bg-white/95 backdrop-blur text-[#0A192F] text-[11px] font-black px-2.5 py-0.5 rounded-lg shadow-xs capitalize">
                          {propertyType}
                        </span>
                      }
                      topRightOverlay={
                        <div className="flex items-center gap-1">
                          {featured && (
                            <div className="bg-[#FFCD00] text-[#0A192F] text-[10px] font-black px-2 py-0.5 rounded-lg shadow-xs flex items-center gap-1">
                              <Star className="w-3 h-3 fill-[#0A192F]" />
                              <span>Destacada</span>
                            </div>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-lg shadow-xs capitalize ${
                              status === 'activa' ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                      }
                    />

                    {/* Datos */}
                    <div className="p-4 space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-xl font-black text-[#0A192F] tabular-nums">
                          {formatPEN(pricePen || 0)}
                        </div>
                        <div className="text-xs font-mono text-slate-500">
                          ~ ${priceUSD.toLocaleString('en-US')} USD
                        </div>
                      </div>

                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2 leading-snug">
                        {title || 'Título del inmueble en Arequipa'}
                      </h4>

                      <p className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#0A192F] shrink-0" />
                        <span className="truncate">
                          {address || 'Dirección'}, {district}
                        </span>
                      </p>

                      {/* Specs */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 font-medium">
                        {bedrooms > 0 && (
                          <span className="flex items-center gap-1">
                            <Bed className="w-3.5 h-3.5 text-slate-400" />
                            {bedrooms} dorms.
                          </span>
                        )}
                        {bathrooms > 0 && (
                          <span className="flex items-center gap-1">
                            <Bath className="w-3.5 h-3.5 text-slate-400" />
                            {bathrooms} bñs.
                          </span>
                        )}
                        {parkingSpots > 0 && (
                          <span className="flex items-center gap-1">
                            <Car className="w-3.5 h-3.5 text-slate-400" />
                            {parkingSpots} coch.
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Maximize className="w-3.5 h-3.5 text-slate-400" />
                          {areaM2} m²
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Footer previa */}
                  <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="truncate">
                      Agente: <strong className="text-slate-800">{tenant.agent_name}</strong>
                    </span>
                    <span className="font-mono text-[10px] text-blue-600 truncate">
                      miapp.com/p/{tenant.slug}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-blue-50/70 border border-blue-200/60 rounded-2xl text-[11px] text-blue-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Sincronización Multi-Tenant</span>
                  </div>
                  <p className="text-blue-700 leading-relaxed text-[11px] break-words">
                    Aislado bajo tu cuenta (<span className="font-mono font-bold">{tenant.slug}</span>) con hasta 4 fotografías optimizadas en Supabase.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Modal: Navegación de pestañas & Botón de Guardado */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          {/* Navegación Anterior / Siguiente entre pestañas */}
          {!mobilePreviewOpen && (
            <div className="flex items-center justify-between sm:justify-start gap-2">
              {activeTab !== 'datos' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === 'amenidades') setActiveTab('galeria');
                    else if (activeTab === 'galeria') setActiveTab('distribucion');
                    else if (activeTab === 'distribucion') setActiveTab('precio');
                    else if (activeTab === 'precio') setActiveTab('datos');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer flex items-center gap-1 min-h-[40px]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Anterior</span>
                </button>
              ) : (
                <div />
              )}

              {activeTab !== 'amenidades' && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === 'datos') setActiveTab('precio');
                    else if (activeTab === 'precio') setActiveTab('distribucion');
                    else if (activeTab === 'distribucion') setActiveTab('galeria');
                    else if (activeTab === 'galeria') setActiveTab('amenidades');
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer flex items-center gap-1 min-h-[40px]"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Botones de acción principales */}
          <div className="flex items-center gap-2.5 sm:ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 sm:bg-transparent rounded-xl transition cursor-pointer min-h-[44px]"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || isProcessingPhotos}
              className="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 text-xs font-black bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] rounded-2xl transition cursor-pointer shadow-lg hover:shadow-xl flex items-center justify-center gap-2 disabled:opacity-50 min-h-[44px]"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#FFCD00]/30 border-t-[#FFCD00] rounded-full animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#FFCD00] shrink-0" />
                  <span>{initialData?.id ? 'Guardar Cambios' : 'Publicar Inmueble'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
