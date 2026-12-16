import React, { useState } from 'react';
import { Tenant, User } from '../types';
import {
  ExternalLink,
  Plus,
  Crown,
  LogOut,
  Menu,
  X,
  ShoppingBag,
  LayoutDashboard,
  Building2,
  Kanban,
  Calendar,
  Camera,
  BarChart3,
  MapPin,
} from 'lucide-react';

type NavView =
  | 'dashboard'
  | 'ventas'
  | 'portafolio'
  | 'crm'
  | 'agenda'
  | 'analisis'
  | 'publico'
  | 'superadmin';

interface NavbarProps {
  currentView: NavView;
  onSelectView: (view: NavView) => void;
  activeTenant: Tenant;
  onOpenNewPropertyModal?: () => void;
  onOpenBrandingModal?: () => void;
  onOpenLocationsModal?: () => void;
  currentUser?: User | null;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onSelectView,
  activeTenant,
  onOpenNewPropertyModal,
  onOpenBrandingModal,
  onOpenLocationsModal,
  currentUser,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: NavView) => {
    onSelectView(view);
    setMobileMenuOpen(false);
  };

  // Logo propio del usuario/inmobiliaria (respaldo al avatar o monograma si aún no sube logo)
  const userLogoSrc = activeTenant.brand_logo_url || activeTenant.avatar_url;
  const isCustomBrandLogo = Boolean(activeTenant.brand_logo_url);
  const agencyInitial = (activeTenant.name || activeTenant.agent_name || 'C').charAt(0).toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-50 glass-presidential transition-all border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6">
          <div className="flex items-center justify-between gap-2 sm:gap-3 h-14 sm:h-16">
            {/* Zone 1: Logo del Usuario / Inmobiliaria Activa (NUNCA el logo principal global) */}
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink">
              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className="text-left group cursor-pointer focus-visible:outline-none min-w-0 flex items-center gap-2 sm:gap-2.5"
              >
                <div
                  className={`h-9 w-9 sm:h-10 sm:w-10 rounded-xl overflow-hidden border border-[#FFCD00]/60 shadow-sm flex items-center justify-center shrink-0 ${
                    isCustomBrandLogo ? 'bg-white p-1' : 'bg-[#0D2240]'
                  }`}
                >
                  {userLogoSrc ? (
                    <img
                      src={userLogoSrc}
                      alt={`Logo de ${activeTenant.name}`}
                      className={`w-full h-full ${isCustomBrandLogo ? 'object-contain' : 'object-cover'}`}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-sm font-black text-[#FFCD00]">{agencyInitial}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm xl:text-base font-black tracking-tight text-white group-hover:text-[#FFCD00] transition-colors whitespace-nowrap block leading-tight truncate max-w-[140px] xs:max-w-[180px] sm:max-w-[200px] lg:max-w-[155px] xl:max-w-[210px]">
                    {activeTenant.name}
                  </span>
                  <span className="text-[10px] text-slate-300 block font-medium truncate max-w-[140px] xs:max-w-[180px] lg:max-w-[155px] xl:max-w-[200px]">
                    {activeTenant.location || 'Arequipa, Perú'}
                  </span>
                </div>
              </button>
            </div>

            {/* Zone 2: Navigation Links (Desktop lg+) */}
            <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 text-[11px] xl:text-xs font-semibold p-1 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shrink-0">
              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className={`px-2 xl:px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'dashboard'
                    ? 'bg-[#FFCD00] text-[#0A192F] font-bold shadow-md'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('ventas')}
                className={`px-2 xl:px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                  currentView === 'ventas'
                    ? 'bg-[#FFCD00] text-[#0A192F] font-black shadow-md'
                    : 'text-white/85 hover:text-white hover:bg-white/10 font-bold'
                }`}
              >
                <ShoppingBag className={`w-3.5 h-3.5 ${currentView === 'ventas' ? 'text-[#0A192F]' : 'text-[#FFCD00]'}`} />
                <span>Ventas</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('portafolio')}
                className={`px-2 xl:px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'portafolio'
                    ? 'bg-[#FFCD00] text-[#0A192F] font-bold shadow-md'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                Portafolio
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('crm')}
                className={`px-2 xl:px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'crm'
                    ? 'bg-[#FFCD00] text-[#0A192F] font-bold shadow-md'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                CRM
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('agenda')}
                className={`px-2 xl:px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'agenda'
                    ? 'bg-[#FFCD00] text-[#0A192F] font-bold shadow-md'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                Agenda
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('analisis')}
                className={`px-2 xl:px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                  currentView === 'analisis'
                    ? 'bg-[#FFCD00] text-[#0A192F] font-bold shadow-md'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Análisis</span>
              </button>
              {currentUser?.role === 'superadmin' && (
                <button
                  type="button"
                  onClick={() => handleNavClick('superadmin')}
                  className={`px-2 xl:px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                    currentView === 'superadmin'
                      ? 'bg-[#FFCD00] text-[#0A192F] font-black shadow-md'
                      : 'text-[#FFCD00] hover:text-white hover:bg-white/10 font-bold'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              )}
            </nav>

            {/* Zone 3: Actions & User Identity */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {onOpenLocationsModal && (
                <button
                  type="button"
                  onClick={onOpenLocationsModal}
                  className="hidden sm:flex items-center gap-1 px-2 xl:px-2.5 py-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 rounded-xl border border-white/15 transition cursor-pointer whitespace-nowrap min-h-[38px]"
                  title="Gestionar Ciudades y Distritos"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#FFCD00] shrink-0" />
                  <span className="hidden 2xl:inline">Ubicaciones</span>
                </button>
              )}

              {onOpenNewPropertyModal && (
                <button
                  type="button"
                  onClick={onOpenNewPropertyModal}
                  className="hidden sm:flex items-center gap-1 px-2.5 xl:px-3 py-1.5 text-xs font-black bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-xl transition shadow-md cursor-pointer whitespace-nowrap min-h-[38px]"
                  title="Agregar nueva propiedad al catálogo"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span className="hidden xl:inline">Propiedad</span>
                </button>
              )}

              {/* User Avatar & Logo Branding Trigger */}
              <button
                type="button"
                onClick={() => onOpenBrandingModal?.()}
                className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-xl border border-white/20 hover:border-[#FFCD00]/60 transition backdrop-blur-md cursor-pointer group min-h-[38px]"
                title="Cambiar tu Logo, Avatar o Portada (PC / Móvil)"
              >
                <div className="relative w-6 h-6 sm:w-7 sm:h-7 rounded-full overflow-hidden bg-white/20 shrink-0 border border-[#FFCD00]">
                  <img
                    src={activeTenant.avatar_url}
                    alt={activeTenant.agent_name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="hidden md:flex flex-col text-left leading-none">
                  <span className="font-bold truncate max-w-[95px] xl:max-w-[115px] text-white text-[11px]">
                    {activeTenant.agent_name.split(' ')[0]}
                  </span>
                  <span className="text-[9px] text-[#FFCD00] font-mono">Tu Logo</span>
                </div>
                <Camera className="w-3.5 h-3.5 text-[#FFCD00] opacity-85 group-hover:opacity-100 shrink-0" />
              </button>

              {/* Public Catalog */}
              <button
                type="button"
                onClick={() => handleNavClick('publico')}
                className={`hidden sm:flex items-center gap-1 px-2.5 xl:px-3 py-1.5 text-xs font-black rounded-xl transition whitespace-nowrap cursor-pointer shadow-md min-h-[38px] ${
                  currentView === 'publico'
                    ? 'bg-white text-[#0A192F]'
                    : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                }`}
                title="Ver tu Web Pública"
              >
                <span className="hidden xl:inline">Web Pública</span>
                <span className="xl:hidden">Web</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#FFCD00]" />
              </button>

              {currentUser && onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="hidden sm:flex p-2 text-slate-300 hover:text-red-400 hover:bg-white/10 rounded-xl transition cursor-pointer min-h-[38px] min-w-[38px] items-center justify-center"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}

              {/* Mobile Hamburger Toggle Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-white hover:text-[#FFCD00] hover:bg-white/10 rounded-xl transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Abrir menú de navegación"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0A192F] border-t border-white/15 px-3.5 sm:px-5 pt-3 pb-6 space-y-3 animate-in slide-in-from-top-2 duration-200 shadow-2xl max-h-[calc(100dvh-3.5rem)] overflow-y-auto">
            {/* Active User Identity & Own Logo Card */}
            <div className="flex items-center justify-between gap-2.5 p-3 bg-white/10 rounded-2xl border border-white/15 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl overflow-hidden border border-[#FFCD00] shrink-0 flex items-center justify-center ${
                    isCustomBrandLogo ? 'bg-white p-1' : 'bg-[#0D2240]'
                  }`}
                >
                  {userLogoSrc ? (
                    <img
                      src={userLogoSrc}
                      alt={activeTenant.name}
                      className={`w-full h-full ${isCustomBrandLogo ? 'object-contain' : 'object-cover'}`}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-sm font-black text-[#FFCD00]">{agencyInitial}</span>
                  )}
                </div>
                <div className="truncate min-w-0">
                  <div className="text-xs font-black text-white truncate">{activeTenant.name}</div>
                  <div className="text-[11px] text-slate-300 truncate">{activeTenant.agent_name}</div>
                  <div className="text-[10px] text-[#FFCD00] font-mono truncate">
                    {activeTenant.location || 'Arequipa, Perú'}
                  </div>
                </div>
              </div>

              {onOpenBrandingModal && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenBrandingModal();
                  }}
                  className="px-2.5 py-2 text-[11px] font-black bg-[#FFCD00] text-[#0A192F] rounded-xl flex items-center gap-1 shrink-0 cursor-pointer shadow-xs min-h-[40px]"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Logo / Avatar</span>
                </button>
              )}
            </div>

            {/* Navigation Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className={`p-3 rounded-2xl flex items-center gap-2 transition cursor-pointer min-h-[44px] ${
                  currentView === 'dashboard'
                    ? 'bg-[#FFCD00] text-[#0A192F]'
                    : 'bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Dashboard</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('ventas')}
                className={`p-3 rounded-2xl flex items-center gap-2 transition cursor-pointer min-h-[44px] ${
                  currentView === 'ventas'
                    ? 'bg-[#FFCD00] text-[#0A192F]'
                    : 'bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <ShoppingBag className={`w-4 h-4 shrink-0 ${currentView === 'ventas' ? 'text-[#0A192F]' : 'text-[#FFCD00]'}`} />
                <span>Ventas</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('portafolio')}
                className={`p-3 rounded-2xl flex items-center gap-2 transition cursor-pointer min-h-[44px] ${
                  currentView === 'portafolio'
                    ? 'bg-[#FFCD00] text-[#0A192F]'
                    : 'bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Portafolio</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('crm')}
                className={`p-3 rounded-2xl flex items-center gap-2 transition cursor-pointer min-h-[44px] ${
                  currentView === 'crm'
                    ? 'bg-[#FFCD00] text-[#0A192F]'
                    : 'bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <Kanban className="w-4 h-4 shrink-0" />
                <span>CRM Canvas</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('agenda')}
                className={`p-3 rounded-2xl flex items-center gap-2 transition cursor-pointer min-h-[44px] ${
                  currentView === 'agenda'
                    ? 'bg-[#FFCD00] text-[#0A192F]'
                    : 'bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Agenda</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('analisis')}
                className={`p-3 rounded-2xl flex items-center gap-2 transition cursor-pointer min-h-[44px] ${
                  currentView === 'analisis'
                    ? 'bg-[#FFCD00] text-[#0A192F]'
                    : 'bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>Análisis</span>
              </button>
            </div>

            {currentUser?.role === 'superadmin' && (
              <button
                type="button"
                onClick={() => handleNavClick('superadmin')}
                className={`w-full p-3 rounded-2xl flex items-center justify-center gap-2 text-xs font-black transition cursor-pointer min-h-[44px] ${
                  currentView === 'superadmin'
                    ? 'bg-[#FFCD00] text-[#0A192F] shadow-lg'
                    : 'bg-amber-400/20 text-[#FFCD00] border border-[#FFCD00]/40 hover:bg-amber-400/30'
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>Consola SuperAdmin</span>
              </button>
            )}

            <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2">
              {onOpenLocationsModal && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenLocationsModal();
                  }}
                  className="col-span-2 py-2.5 px-3 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
                >
                  <MapPin className="w-4 h-4 text-[#FFCD00]" />
                  <span>Ubicaciones (Ciudades y Distritos)</span>
                </button>
              )}

              {onOpenNewPropertyModal && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenNewPropertyModal();
                  }}
                  className="py-2.5 px-3 text-xs font-black bg-[#FFCD00] text-[#0A192F] rounded-xl flex items-center justify-center gap-1.5 shadow-md cursor-pointer min-h-[44px]"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>+ Propiedad</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleNavClick('publico')}
                className="py-2.5 px-3 text-xs font-bold bg-white/15 text-white rounded-xl flex items-center justify-center gap-1.5 hover:bg-white/20 transition cursor-pointer min-h-[44px]"
              >
                <span>Web Pública</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#FFCD00]" />
              </button>
            </div>

            {currentUser && (
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-white truncate">{currentUser.full_name}</span>
                  <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded text-white font-mono uppercase shrink-0">
                    {currentUser.role}
                  </span>
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="text-red-300 hover:text-red-100 flex items-center gap-1 text-xs font-bold cursor-pointer py-2 px-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Salir</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Bottom Sticky Tab Bar for Mobile/Tablet (<= lg) — Ergonomic Thumb Reach */}
      <nav
        aria-label="Navegación rápida móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#0A192F]/95 backdrop-blur-lg border-t border-white/15 px-1 flex items-center justify-around shadow-2xl"
      >
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition cursor-pointer ${
            currentView === 'dashboard' ? 'text-[#FFCD00]' : 'text-slate-300 hover:text-white'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Inicio</span>
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('ventas')}
          className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition cursor-pointer ${
            currentView === 'ventas' ? 'text-[#FFCD00]' : 'text-slate-300 hover:text-white'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Ventas</span>
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('portafolio')}
          className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition cursor-pointer ${
            currentView === 'portafolio' ? 'text-[#FFCD00]' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Inmuebles</span>
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('crm')}
          className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition cursor-pointer ${
            currentView === 'crm' ? 'text-[#FFCD00]' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Kanban className="w-4 h-4" />
          <span>CRM</span>
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('analisis')}
          className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition cursor-pointer ${
            currentView === 'analisis' ? 'text-[#FFCD00]' : 'text-slate-300 hover:text-white'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Análisis</span>
        </button>
      </nav>
    </>
  );
};
