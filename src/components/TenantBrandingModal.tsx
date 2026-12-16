import React, { useEffect, useState } from 'react';
import { Tenant } from '../types';
import { ImageUploadControl } from './ImageUploadControl';
import { CheckCircle2, Palette, Sparkles, X } from 'lucide-react';

interface TenantBrandingModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: Tenant;
  onSave: (
    tenantId: string,
    updates: Partial<Tenant>
  ) => Promise<void> | void;
}

const AVATAR_PRESETS = [
  {
    label: 'Agente Ejecutivo 1',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
  },
  {
    label: 'Agente Ejecutivo 2',
    url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80',
  },
  {
    label: 'Agente Ejecutivo 3',
    url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80',
  },
  {
    label: 'Agente Ejecutivo 4',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
  },
  {
    label: 'Agente Ejecutivo 5',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
  },
];

export const TenantBrandingModal: React.FC<TenantBrandingModalProps> = ({
  isOpen,
  onClose,
  tenant,
  onSave,
}) => {
  const [avatarUrl, setAvatarUrl] = useState(tenant.avatar_url || '');
  const [brandLogoUrl, setBrandLogoUrl] = useState(tenant.brand_logo_url || '');
  const [coverImageUrl, setCoverImageUrl] = useState(tenant.cover_image_url || '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAvatarUrl(tenant.avatar_url || '');
      setBrandLogoUrl(tenant.brand_logo_url || '');
      setCoverImageUrl(tenant.cover_image_url || '');
    }
  }, [isOpen, tenant]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave(tenant.id, {
        avatar_url: avatarUrl || tenant.avatar_url,
        brand_logo_url: brandLogoUrl,
        cover_image_url: coverImageUrl,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between gap-2 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FFCD00] text-[#0A192F] flex items-center justify-center font-black shrink-0 shadow-md">
              <Palette className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-sm sm:text-base text-white truncate">
                Identidad Visual · Logo, Avatar y Portada
              </h3>
              <p className="text-[11px] text-slate-300 truncate">
                Sube imágenes desde tu PC o celular para {tenant.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="p-2 text-slate-300 hover:text-white rounded-xl hover:bg-white/10 transition cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Todas las imágenes se optimizan automáticamente y se sincronizan en Supabase para tu panel interno y tu catálogo web público (<strong className="font-mono">/p/{tenant.slug}</strong>).
            </span>
          </div>

          {/* 1. Avatar del Agente / Titular */}
          <ImageUploadControl
            label="1. Avatar / Foto de Perfil del Agente"
            helperText="Se muestra en tu Dashboard, Navbar y tarjeta de contacto pública."
            value={avatarUrl}
            onChange={setAvatarUrl}
            purpose="avatar"
            cameraFacing="user"
            presets={AVATAR_PRESETS}
            allowRemove={false}
          />

          {/* 2. Logo de la Inmobiliaria */}
          <ImageUploadControl
            label="2. Logo de tu Inmobiliaria / Marca Personal"
            helperText="Soporta PNG/WEBP con fondo transparente. Se muestra en el encabezado del sistema y tu web pública."
            value={brandLogoUrl}
            onChange={setBrandLogoUrl}
            purpose="logo"
            cameraFacing="environment"
            allowRemove={true}
            emptyPlaceholder="Sin logo cargado"
          />

          {/* 3. Imagen de Portada / Otros */}
          <ImageUploadControl
            label="3. Banner / Portada Principal (y otros visuales)"
            helperText="Fondo panorámico para el encabezado de tu Dashboard y tu portal web público."
            value={coverImageUrl}
            onChange={setCoverImageUrl}
            purpose="banner"
            cameraFacing="environment"
            allowRemove={true}
            emptyPlaceholder="Sin portada personalizada"
          />

          {/* Footer */}
          <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[42px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 text-xs font-black bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-1.5 min-h-[44px] disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4 text-[#FFCD00]" />
              <span>{isSaving ? 'Guardando...' : 'Guardar Identidad Visual'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
