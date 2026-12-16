import React, { useState } from 'react';
import { User, Tenant } from '../types';
import { 
  Building2, 
  Lock, 
  Mail, 
  ArrowRight, 
  Check, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Sparkles, 
  ExternalLink,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  UserCheck,
  Compass
} from 'lucide-react';

interface LoginScreenProps {
  users: User[];
  tenants: Tenant[];
  onLoginSuccess: (user: User, tenant?: Tenant) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  tenants,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSuperAdminAlias = (input: string) => {
    const normalized = input.trim().toLowerCase().replace(/\s+/g, '');
    return [
      'yulis',
      'yulis@inmotenant.pe',
      'admin@inmotenant.pe',
      'superusuario',
      'superadmin',
      'super-usuario',
      'super_usuario',
      'super-admin',
      'super_admin',
    ].includes(normalized);
  };

  // Intentar login con usuario o email y contraseña requerida
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanInput = username.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanInput) {
      setErrorMessage('Por favor ingresa tu usuario.');
      return;
    }
    if (!cleanPassword) {
      setErrorMessage('Por favor ingresa tu contraseña.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const superAdminMatch = isSuperAdminAlias(cleanInput);

      // Buscar usuario por username, email o alias de Super Usuario
      let foundUser = superAdminMatch
        ? users.find((u) => u.role === 'superadmin')
        : users.find((u) => {
            const uName = (u.username || '').toLowerCase();
            const uEmail = (u.email || '').toLowerCase();
            if (cleanInput === 'valeria' && (uName === 'valeria' || uEmail.includes('valeria') || u.tenant_id === 'b3f81e62-814a-4d7a-9db1-d3a958e41a01')) return true;
            if (cleanInput === 'carlos' && (uName === 'carlos' || uEmail.includes('carlos') || u.tenant_id === 'e7c41a29-5d21-4d33-91b7-a5170d9a6c02')) return true;
            return uName === cleanInput || uEmail === cleanInput || uEmail.startsWith(`${cleanInput}@`);
          });

      // Respaldo garantizado del Super Usuario si aún está cargando la sesión o la lista de usuarios
      if (!foundUser && superAdminMatch) {
        let savedAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80';
        try {
          const stored = typeof window !== 'undefined' ? window.localStorage.getItem('inmotenant_superadmin_avatar') : null;
          if (stored) savedAvatar = stored;
        } catch {
          // ignorar storage
        }
        foundUser = {
          id: 'u1-superadmin-001',
          tenant_id: 'global',
          username: 'yulis',
          password: '41r4m3v0l',
          email: 'yulis@inmotenant.pe',
          role: 'superadmin',
          full_name: 'Yulis (Super Usuario)',
          phone: '+51 954 000 999',
          status: 'active',
          avatar_url: savedAvatar,
          created_at: '2026-01-15T08:00:00Z',
          last_login: new Date().toISOString(),
        };
      }

      if (!foundUser) {
        setErrorMessage(
          `No se encontró el usuario "${username}". Verifica el nombre de usuario o correo asignado.`
        );
        setIsLoading(false);
        return;
      }

      // Validar contraseñas exactas asignadas por el sistema
      let validPassword = foundUser.password;
      if (superAdminMatch || foundUser.role === 'superadmin') {
        validPassword = '41r4m3v0l';
      } else if (cleanInput === 'valeria' || foundUser.tenant_id === 'b3f81e62-814a-4d7a-9db1-d3a958e41a01') {
        validPassword = foundUser.password || '0987654321';
      } else if (cleanInput === 'carlos' || foundUser.tenant_id === 'e7c41a29-5d21-4d33-91b7-a5170d9a6c02') {
        validPassword = foundUser.password || '1234567890';
      }

      if (validPassword && cleanPassword !== validPassword) {
        setErrorMessage('Contraseña incorrecta. Por favor verifica tus credenciales.');
        setIsLoading(false);
        return;
      }

      if (foundUser.status === 'suspended') {
        setErrorMessage('Esta cuenta se encuentra temporalmente suspendida por el Super Usuario.');
        setIsLoading(false);
        return;
      }

      // Encontrar el tenant asociado al usuario
      const associatedTenant = tenants.find((t) => t.id === foundUser.tenant_id) || tenants[0];

      // Nunca recordar credenciales del Super Usuario
      if (foundUser.role === 'superadmin') {
        setRememberMe(false);
      }

      setIsLoading(false);
      onLoginSuccess(foundUser, associatedTenant);
    }, 350);
  };

  // Login rápido con credenciales exactas
  const handleQuickLogin = (demoUser: User, demoUsername: string, demoPassword: string) => {
    setUsername(demoUsername);
    setPassword(demoPassword);
    setIsLoading(true);

    setTimeout(() => {
      const associatedTenant = tenants.find((t) => t.id === demoUser.tenant_id) || tenants[0];
      setIsLoading(false);
      onLoginSuccess(demoUser, associatedTenant);
    }, 250);
  };

  // Cuentas destacadas: 1 Cuenta (Tenant) = 1 Usuario Titular Único
  const valeriaUser = users.find((u) => u.email.includes('valeria') || u.username === 'valeria') || users.find((u) => u.tenant_id === 'b3f81e62-814a-4d7a-9db1-d3a958e41a01');
  const carlosUser = users.find((u) => u.email.includes('carlos') || u.username === 'carlos') || users.find((u) => u.tenant_id === 'e7c41a29-5d21-4d33-91b7-a5170d9a6c02');
  const otherUsers = users.filter((u) => 
    u.role !== 'superadmin' && 
    u.id !== valeriaUser?.id && 
    u.id !== carlosUser?.id && 
    u.username !== 'valeria' && 
    u.username !== 'carlos'
  );

  return (
    <div className="min-h-screen bg-[#06101E] text-slate-100 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Glow ambiental de fondo */}
      <div className="absolute top-0 right-1/4 -mt-20 w-[600px] h-[600px] bg-[#FFCD00]/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 left-10 -mb-20 w-[500px] h-[500px] bg-blue-600/15 rounded-full blur-[140px] pointer-events-none" />

      {/* Header Superior Delgado (Logo Principal exclusivo de la Pantalla Principal) */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 sm:h-12 rounded-xl overflow-hidden border border-[#FFCD00]/50 bg-[#0063A8] shadow-lg shrink-0 flex items-center">
            <img
              src="/assets/aistudio/Logo_youtube_e487ef9f.png"
              alt="Logo Creativa Bienes Raices"
              className="h-full w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <span className="font-black text-base sm:text-xl text-white tracking-tight block leading-tight truncate">
              Creativa Bienes Raices
            </span>
            <span className="text-[10px] sm:text-[11px] text-[#FFCD00] font-bold uppercase tracking-wider block truncate">
              Plataforma Inmobiliaria Multi-Tenant
            </span>
          </div>
        </div>
      </header>

      {/* Main Container Dividido */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center w-full">
          
          {/* Columna Izquierda: Identidad y Propuesta de Valor */}
          <div className="lg:col-span-6 space-y-4 sm:space-y-6">
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.12]">
                El SaaS diseñado para agencias y agentes en <span className="text-[#FFCD00]">Arequipa</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                Cada usuario gestiona su propio logo, portafolio de inmuebles, ubicaciones personalizadas y prospectos en un entorno aislado con <strong className="text-white">PostgreSQL RLS</strong>.
              </p>
            </div>

            {/* Beneficios Clave */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 sm:pt-2">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm space-y-1">
                <div className="w-7 h-7 rounded-lg bg-[#FFCD00]/20 text-[#FFCD00] flex items-center justify-center font-bold">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-white">Aislamiento RLS</div>
                <div className="text-[11px] text-slate-400 leading-snug">
                  Datos 100% segregados por <code className="font-mono text-slate-300">tenant_id</code>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm space-y-1">
                <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                  <Compass className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-white">CRM & Canvas 2D</div>
                <div className="text-[11px] text-slate-400 leading-snug">
                  Grafo de prospectos y propiedades de Arequipa
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm space-y-1">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <ExternalLink className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-white">Portal Web Propio</div>
                <div className="text-[11px] text-slate-400 leading-snug">
                  Subdominio o slug público para cada inmobiliaria
                </div>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Tarjeta de Acceso y Formulario */}
          <div className="lg:col-span-6 max-w-lg w-full mx-auto">
            <div className="bg-[#0A192F]/90 backdrop-blur-xl border border-white/20 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl space-y-5 sm:space-y-6 text-white relative">
              
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Iniciar Sesión
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Ingresa a la cuenta asignada a tu agencia o perfil de SuperAdmin.
                </p>
              </div>

              {/* Mensaje de Error */}
              {errorMessage && (
                <div className="p-3.5 rounded-2xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs flex items-start gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="flex-1 text-[11px] leading-relaxed">
                    {errorMessage}
                  </div>
                  <button
                    onClick={() => setErrorMessage(null)}
                    className="text-red-400 hover:text-white"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Formulario Manual de Acceso */}
              <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 block">
                    Usuario
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      autoComplete="off"
                      placeholder="Ej: valeria, carlos"
                      value={username}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUsername(val);
                        if (isSuperAdminAlias(val)) {
                          setRememberMe(false);
                        }
                      }}
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-black/40 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#FFCD00] focus:border-transparent transition font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300">
                      Contraseña
                    </label>
                    <span className="text-[10px] text-[#FFCD00] font-mono">
                      Plan Único: S/. 99.00/mes
                    </span>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      placeholder="Ingresa tu contraseña"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 text-xs bg-black/40 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#FFCD00] focus:border-transparent transition font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {!isSuperAdminAlias(username) && (
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded bg-black/40 border-white/20 text-[#FFCD00] focus:ring-[#FFCD00]"
                      />
                      <span>Recordar credenciales</span>
                    </label>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 bg-[#FFCD00] hover:bg-[#E6B800] disabled:opacity-50 text-[#0A192F] font-black text-xs rounded-2xl transition shadow-xl hover:shadow-2xl hover:scale-101 cursor-pointer flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-[#0A192F]/30 border-t-[#0A192F] rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Acceder a la Cuenta</span>
                      <ArrowRight className="w-4 h-4 text-[#0A192F]" />
                    </>
                  )}
                </button>
              </form>

              {/* Divisor con texto */}
              <div className="relative flex items-center justify-center">
                <div className="border-t border-white/15 flex-1" />
                <span className="bg-[#0A192F] px-2.5 sm:px-3 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 text-center">
                  Cuentas Demo (1 Clic)
                </span>
                <div className="border-t border-white/15 flex-1" />
              </div>

              {/* Botones de Acceso Rápido por Rol */}
              <div className="space-y-2.5">
                {/* 1. Cuenta Titular 1: Valeria Mendoza Inmobiliaria */}
                {valeriaUser && (
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(valeriaUser, 'valeria', '0987654321')}
                    className="w-full p-2.5 sm:p-3 rounded-2xl bg-white/5 hover:bg-white/15 transition-all border border-white/10 flex items-center justify-between gap-2 group cursor-pointer text-left min-h-[56px]"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold shrink-0">
                        <Briefcase className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate text-white">
                          Valeria Mendoza Inmobiliaria
                        </div>
                        <div className="text-[10px] text-slate-300 font-mono truncate">
                          <strong className="text-[#FFCD00]">valeria</strong> · <strong className="text-[#FFCD00]">0987654321</strong>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase px-1.5 sm:px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-400/30">
                        Titular
                      </span>
                      <span className="text-[9px] text-[#FFCD00] font-mono font-bold mt-0.5">
                        S/. 99/mes
                      </span>
                    </div>
                  </button>
                )}

                {/* 3. Cuenta Titular 2: Carlos Benavente Bienes Raíces */}
                {carlosUser && (
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(carlosUser, 'carlos', '1234567890')}
                    className="w-full p-2.5 sm:p-3 rounded-2xl bg-white/5 hover:bg-white/15 transition-all border border-white/10 flex items-center justify-between gap-2 group cursor-pointer text-left min-h-[56px]"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate text-white">
                          Carlos Benavente Bienes Raices
                        </div>
                        <div className="text-[10px] text-slate-300 font-mono truncate">
                          <strong className="text-[#FFCD00]">carlos</strong> · <strong className="text-[#FFCD00]">1234567890</strong>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase px-1.5 sm:px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-400/30">
                        Titular
                      </span>
                      <span className="text-[9px] text-[#FFCD00] font-mono font-bold mt-0.5">
                        S/. 99/mes
                      </span>
                    </div>
                  </button>
                )}

                {/* Nuevas Cuentas Creadas Dinámicamente */}
                {otherUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleQuickLogin(u, u.username || u.email, u.password || '123456')}
                    className="w-full p-2.5 sm:p-3 rounded-2xl bg-white/5 hover:bg-white/15 transition-all border border-emerald-500/30 flex items-center justify-between gap-2 group cursor-pointer text-left min-h-[56px]"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <img
                        src={u.avatar_url || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80'}
                        alt={u.full_name}
                        className="w-8 h-8 rounded-xl object-cover shrink-0 ring-1 ring-emerald-400"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate text-white">
                          {u.full_name}
                        </div>
                        <div className="text-[10px] text-slate-300 font-mono truncate">
                          <strong className="text-emerald-400">{u.username}</strong> {u.password ? `· ${u.password}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        Activa
                      </span>
                      <span className="text-[9px] text-[#FFCD00] font-mono font-bold mt-0.5">
                        S/. 99/mes
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Inferior */}
      <footer className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-white/10 text-center sm:text-left">
        <div>
          Creativa Bienes Raices · Plataforma Multi-Tenant para Corredores y Agencias Inmobiliarias
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-slate-400 font-mono">
          <span>Arequipa, Perú</span>
          <span>·</span>
          <span>PostgreSQL RLS</span>
          <span>·</span>
          <span className="text-[#FFCD00]">Soles (PEN)</span>
        </div>
      </footer>
    </div>
  );
};
