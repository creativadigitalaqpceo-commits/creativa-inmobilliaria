import React, { useId, useState } from 'react';
import {
  Camera,
  Check,
  Image as ImageIcon,
  Monitor,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  compressImageFile,
  IMAGE_UPLOAD_PRESETS,
  ImageUploadPurpose,
} from '../utils/imageProcessor';

interface ImagePresetOption {
  label: string;
  url: string;
}

interface ImageUploadControlProps {
  label: string;
  helperText?: string;
  value: string;
  onChange: (dataUrl: string) => void;
  purpose: ImageUploadPurpose;
  cameraFacing?: 'user' | 'environment';
  presets?: ImagePresetOption[];
  allowRemove?: boolean;
  emptyPlaceholder?: string;
  compact?: boolean;
}

export const ImageUploadControl: React.FC<ImageUploadControlProps> = ({
  label,
  helperText,
  value,
  onChange,
  purpose,
  cameraFacing = purpose === 'avatar' ? 'user' : 'environment',
  presets,
  allowRemove = true,
  emptyPlaceholder = 'Sin imagen cargada',
  compact = false,
}) => {
  const fileInputId = useId();
  const cameraInputId = useId();

  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const presetConfig = IMAGE_UPLOAD_PRESETS[purpose];

  const handleFileSelected = async (file?: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    setFeedback(null);
    setIsProcessing(true);

    try {
      const compressed = await compressImageFile(
        file,
        presetConfig.maxDimension,
        presetConfig.quality,
        presetConfig.preserveTransparency
      );
      onChange(compressed);
      setFeedback('Imagen cargada y optimizada desde tu dispositivo.');
      setTimeout(() => setFeedback(null), 3200);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo cargar la imagen. Intenta con JPG, PNG o WEBP.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const renderPreviewBox = () => {
    if (purpose === 'avatar') {
      return (
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#FFCD00] bg-slate-100 shrink-0 shadow-sm flex items-center justify-center">
          {value ? (
            <img
              src={value}
              alt={label}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <ImageIcon className="w-6 h-6 text-slate-400" />
          )}
        </div>
      );
    }

    if (purpose === 'logo') {
      return (
        <div
          className="w-20 h-16 sm:w-24 sm:h-20 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 shadow-xs flex items-center justify-center p-1.5"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
            backgroundSize: '12px 12px',
            backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
          }}
        >
          {value ? (
            <img
              src={value}
              alt={label}
              className="max-w-full max-h-full object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="text-[10px] text-slate-400 font-semibold text-center px-1">
              Sin logo
            </span>
          )}
        </div>
      );
    }

    if (purpose === 'banner') {
      return (
        <div className="w-full sm:w-36 h-20 rounded-2xl overflow-hidden border border-slate-200 bg-[#0A192F]/10 shrink-0 shadow-xs flex items-center justify-center">
          {value ? (
            <img
              src={value}
              alt={label}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="text-[10px] text-slate-500 font-semibold text-center px-2">
              {emptyPlaceholder}
            </span>
          )}
        </div>
      );
    }

    return (
      <div className="w-20 h-20 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0 shadow-xs flex items-center justify-center">
        {value ? (
          <img
            src={value}
            alt={label}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <ImageIcon className="w-6 h-6 text-slate-400" />
        )}
      </div>
    );
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={handleDrop}
      className={`rounded-2xl border-2 transition-all ${
        compact ? 'p-3' : 'p-3.5 sm:p-4'
      } space-y-3 ${
        isDragging
          ? 'border-[#FFCD00] bg-amber-50/70'
          : 'border-dashed border-slate-200 bg-slate-50/70 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#0A192F] flex flex-wrap items-center gap-1.5">
            <span>{label}</span>
            <span className="text-[10px] font-mono bg-white border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded">
              PC & Móvil
            </span>
          </div>
          {helperText && (
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{helperText}</p>
          )}
        </div>

        {allowRemove && value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setFeedback(null);
              setErrorMsg(null);
            }}
            className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer shrink-0"
            title="Quitar imagen"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Quitar</span>
          </button>
        )}
      </div>

      {/* Preview + Controles PC / Móvil */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        {renderPreviewBox()}

        <div className="flex-1 space-y-2 min-w-0">
          {/* Inputs ocultos reales */}
          <input
            id={fileInputId}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              handleFileSelected(file);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            id={cameraInputId}
            type="file"
            accept="image/*"
            capture={cameraFacing}
            onChange={(e) => {
              const file = e.target.files?.[0];
              handleFileSelected(file);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
            <label
              htmlFor={fileInputId}
              className="px-3 py-2 text-xs font-black bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs min-h-[40px] text-center"
            >
              {isProcessing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Upload className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Subir Archivo (PC / Galería)</span>
            </label>

            <label
              htmlFor={cameraInputId}
              className="px-3 py-2 text-xs font-bold bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs min-h-[40px] text-center"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span>Tomar Foto (Móvil)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Monitor className="w-3 h-3" /> Arrastra una imagen desde tu PC
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Smartphone className="w-3 h-3" /> Galería o cámara del celular
            </span>
          </div>
        </div>
      </div>

      {/* Presets opcionales (ej. Avatares rápidos) */}
      {presets && presets.length > 0 && (
        <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            O elige una opción rápida:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {presets.map((preset) => {
              const selected = value === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => onChange(preset.url)}
                  title={preset.label}
                  className={`relative w-10 h-10 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                    selected
                      ? 'border-[#0A192F] ring-2 ring-[#FFCD00] scale-105'
                      : 'border-slate-200 hover:border-slate-400 opacity-85 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {selected && (
                    <div className="absolute inset-0 bg-[#0A192F]/30 flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 text-[#FFCD00] stroke-[3]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {feedback && (
        <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl">
          {errorMsg}
        </div>
      )}
    </div>
  );
};
