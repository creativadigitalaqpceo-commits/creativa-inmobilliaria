import React, { useState } from 'react';
import { 
  Tenant, 
  User, 
  Property, 
  Lead, 
  Appointment, 
  TenantPlan, 
  TenantStatus, 
  SubscriptionCycle,
  SubscriptionStatus,
  SubscriptionPayment,
  ManagedLocation
} from '../types';
import { formatPEN } from '../utils/formatters';
import { generateUUID } from '../utils/uuid';
import { ImageUploadControl } from './ImageUploadControl';
import { AnalisisView } from './AnalisisView';
import { LocationsManagerModal } from './LocationsManagerModal';
import { 
  ShieldCheck, 
  Building2, 
  TrendingUp, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Check, 
  X, 
  CheckCircle2, 
  Sparkles, 
  DollarSign, 
  Crown, 
  CreditCard, 
  Receipt, 
  CalendarRange, 
  Clock3, 
  Ban, 
  LogOut, 
  AlertTriangle,
  User as UserIcon,
  Phone,
  Mail,
  Lock,
  Layers,
  Eye,
  EyeOff,
  Camera,
  Image as ImageIcon,
  BarChart3,
  MapPin
} from 'lucide-react';

interface SuperAdminDashboardViewProps {
  tenants: Tenant[];
  users: User[];
  properties: Property[];
  leads: Lead[];
  appointments: Appointment[];
  activeTenant: Tenant;
  currentUser?: User | null;
  onLogout?: () => void;
  onCreateTenantAccount: (tenant: Omit<Tenant, 'id' | 'created_at'>) => Promise<void> | void;
  onUpdateTenantAccount: (id: string, updates: Partial<Tenant>) => Promise<void> | void;
  onDeleteTenantAccount: (id: string) => Promise<void> | void;
  onUpdateTenantSubscription: (tenantId: string, subscriptionData: Partial<Tenant>, newPayment?: SubscriptionPayment) => Promise<void> | void;
  onUpdateSuperAdminAvatar?: (avatarUrl: string) => void;
  onSaveTenantLocations?: (
    tenantId: string,
    locations: ManagedLocation[],
    options?: { primaryCity?: string; renamedDistricts?: Array<{ from: string; to: string }> }
  ) => Promise<void> | void;
}

const DEFAULT_AVATARS = [
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
];

const PLAN_PRICE_PEN = 99; // Único plan de suscripción: S/. 99.00 mensual
const PLAN_PRICES: Record<string, number> = {
  standard: 99,
  pro: 99,
  starter: 99,
  enterprise: 99,
};

export const SuperAdminDashboardView: React.FC<SuperAdminDashboardViewProps> = ({
  tenants,
  users,
  properties,
  leads,
  appointments,
  currentUser,
  onLogout,
  onCreateTenantAccount,
  onUpdateTenantAccount,
  onDeleteTenantAccount,
  onUpdateTenantSubscription,
  onUpdateSuperAdminAvatar,
  onSaveTenantLocations,
}) => {
  // Navigation tabs within SuperAdmin: 'accounts' | 'subscriptions' | 'analysis' | 'metrics'
  const [activeTab, setActiveTab] = useState<'accounts' | 'subscriptions' | 'analysis' | 'metrics'>('accounts');

  // Search & Filter States
  const [accountSearch, setAccountSearch] = useState('');
  const [accountPlanFilter, setAccountPlanFilter] = useState<string>('todos');
  const [accountStatusFilter, setAccountStatusFilter] = useState<string>('todos');

  const [subSearch, setSubSearch] = useState('');
  const [subStatusFilter, setSubStatusFilter] = useState<string>('todos');
  const [subCycleFilter, setSubCycleFilter] = useState<string>('todos');

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Tenant | null>(null);

  // SuperAdmin Avatar Modal & Receipt Image Zoom
  const [isSuperAdminAvatarModalOpen, setIsSuperAdminAvatarModalOpen] = useState(false);
  const [superAdminAvatarDraft, setSuperAdminAvatarDraft] = useState(
    currentUser?.avatar_url || DEFAULT_AVATARS[3]
  );
  const [zoomedReceiptImage, setZoomedReceiptImage] = useState<string | null>(null);

  // Subscription Modals
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedTenantForPayment, setSelectedTenantForPayment] = useState<Tenant | null>(null);

  const [isEditSubModalOpen, setIsEditSubModalOpen] = useState(false);
  const [selectedTenantForEditSub, setSelectedTenantForEditSub] = useState<Tenant | null>(null);

  const [isReceiptsModalOpen, setIsReceiptsModalOpen] = useState(false);
  const [selectedTenantForReceipts, setSelectedTenantForReceipts] = useState<Tenant | null>(null);

  // Delete Confirmation Modal
  const [accountToDelete, setAccountToDelete] = useState<Tenant | null>(null);

  // Locations Modal per Tenant
  const [tenantForLocations, setTenantForLocations] = useState<Tenant | null>(null);

  // Password reveal state
  const [showModalPassword, setShowModalPassword] = useState(false);

  // Account Form State (1 cuenta = 1 usuario titular)
  const [accountForm, setAccountForm] = useState({
    name: '',
    slug: '',
    username: '',
    password: '',
    agent_name: '',
    email: '',
    phone: '+51 9',
    avatar_url: DEFAULT_AVATARS[0],
    brand_logo_url: '',
    cover_image_url: '',
    bio: '',
    location: 'Arequipa, Perú',
    plan: 'standard' as TenantPlan,
    status: 'active' as TenantStatus,
    properties_limit: 50,
    subscription_cycle: 'mensual' as SubscriptionCycle,
    subscription_price_pen: 99,
  });

  // Payment Form State
  const [paymentForm, setPaymentForm] = useState({
    monthsToAdd: 1,
    amount_pen: 99,
    payment_method: 'transferencia_bcp' as SubscriptionPayment['payment_method'],
    receipt_number: `BCP-OP-${Math.floor(100000 + Math.random() * 900000)}`,
    receipt_image_url: '',
    notes: 'Renovación de suscripción SaaS Creativa Bienes Raices (S/. 99.00/mes)',
    payment_date: new Date().toISOString().split('T')[0],
  });

  // Edit Subscription Form State
  const [editSubForm, setEditSubForm] = useState({
    subscription_status: 'al_dia' as SubscriptionStatus,
    subscription_cycle: 'mensual' as SubscriptionCycle,
    subscription_price_pen: 99,
    subscription_start: new Date().toISOString().split('T')[0],
    subscription_end: '',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Helper para cálculo de días restantes de suscripción
  const getSubscriptionDetails = (t: Tenant) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const endDateStr = t.subscription_end || t.next_billing_date;
    if (!endDateStr) {
      return {
        daysRemaining: 30,
        status: (t.subscription_status || 'al_dia') as SubscriptionStatus,
        label: 'Sin fecha registrada',
        badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    }

    const end = new Date(endDateStr);
    end.setHours(0, 0, 0, 0);
    const diffTime = end.getTime() - today.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let status: SubscriptionStatus = t.subscription_status || 'al_dia';
    let label = `${daysRemaining} días restantes`;
    let badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-300';

    if (t.status === 'suspended') {
      status = 'vencido';
      label = 'Suspendido';
      badgeColor = 'bg-red-100 text-red-800 border-red-300';
    } else if (daysRemaining < 0) {
      status = 'vencido';
      label = `Vencido hace ${Math.abs(daysRemaining)} días`;
      badgeColor = 'bg-red-100 text-red-800 border-red-300';
    } else if (daysRemaining <= 3) {
      status = 'gracia';
      label = `Vence en ${daysRemaining} días (Período Crítico)`;
      badgeColor = 'bg-rose-100 text-rose-800 border-rose-300';
    } else if (daysRemaining <= 7) {
      status = 'por_vencer';
      label = `Vence en ${daysRemaining} días`;
      badgeColor = 'bg-amber-100 text-amber-900 border-amber-300';
    }

    return {
      daysRemaining,
      status,
      label,
      badgeColor,
      formattedEnd: endDateStr,
    };
  };

  // Metrics Calculations
  const totalAccountsCount = tenants.length;
  const totalPropertiesCount = properties.length;
  const totalPortfolioValuePEN = properties.reduce((acc, p) => acc + (p.price_pen || 0), 0);
  const totalLeadsCount = leads.length;

  // Subscription Metrics
  const activeTenantsList = tenants.filter((t) => (t.status || 'active') === 'active');
  const mrrPEN = activeTenantsList.reduce((acc, t) => {
    const monthlyRate = t.subscription_price_pen || PLAN_PRICE_PEN;
    return acc + monthlyRate;
  }, 0);

  const subStats = tenants.reduce(
    (acc, t) => {
      const details = getSubscriptionDetails(t);
      if (details.status === 'al_dia') acc.alDia++;
      else if (details.status === 'por_vencer' || details.status === 'gracia') acc.porVencer++;
      else if (details.status === 'vencido') acc.vencido++;
      return acc;
    },
    { alDia: 0, porVencer: 0, vencido: 0 }
  );

  // Filtered Accounts (1 cuenta = 1 usuario)
  const filteredAccounts = tenants.filter((t) => {
    if (accountStatusFilter !== 'todos' && (t.status || 'active') !== accountStatusFilter) return false;
    if (accountSearch.trim()) {
      const q = accountSearch.toLowerCase();
      const matchName = t.name.toLowerCase().includes(q);
      const matchAgent = t.agent_name.toLowerCase().includes(q);
      const matchSlug = t.slug.toLowerCase().includes(q);
      const matchEmail = t.email.toLowerCase().includes(q);
      const matchUsername = (t.username || '').toLowerCase().includes(q);
      if (!matchName && !matchAgent && !matchSlug && !matchEmail && !matchUsername) return false;
    }
    return true;
  });

  // Filtered Subscriptions
  const filteredSubscriptions = tenants.filter((t) => {
    const details = getSubscriptionDetails(t);
    if (subStatusFilter !== 'todos') {
      if (subStatusFilter === 'al_dia' && details.status !== 'al_dia') return false;
      if (subStatusFilter === 'por_vencer' && (details.status !== 'por_vencer' && details.status !== 'gracia')) return false;
      if (subStatusFilter === 'vencido' && details.status !== 'vencido') return false;
    }
    if (subCycleFilter !== 'todos' && (t.subscription_cycle || 'mensual') !== subCycleFilter) return false;
    if (subSearch.trim()) {
      const q = subSearch.toLowerCase();
      const matchName = t.name.toLowerCase().includes(q);
      const matchAgent = t.agent_name.toLowerCase().includes(q);
      const matchEmail = t.email.toLowerCase().includes(q);
      if (!matchName && !matchAgent && !matchEmail) return false;
    }
    return true;
  });

  // Handlers for Account Modal (1 cuenta = 1 usuario)
  const handleOpenCreateAccount = () => {
    setEditingAccount(null);
    setShowModalPassword(false);
    setAccountForm({
      name: '',
      slug: '',
      username: '',
      password: '',
      agent_name: '',
      email: '',
      phone: '+51 9',
      avatar_url: DEFAULT_AVATARS[0],
      brand_logo_url: '',
      cover_image_url: '',
      bio: '',
      location: 'Arequipa, Perú',
      plan: 'standard',
      status: 'active',
      properties_limit: 50,
      subscription_cycle: 'mensual',
      subscription_price_pen: PLAN_PRICE_PEN,
    });
    setIsAccountModalOpen(true);
  };

  const handleOpenEditAccount = (t: Tenant) => {
    setEditingAccount(t);
    setShowModalPassword(false);
    setAccountForm({
      name: t.name,
      slug: t.slug,
      username: t.username || t.slug,
      password: t.password || '',
      agent_name: t.agent_name,
      email: t.email,
      phone: t.phone,
      avatar_url: t.avatar_url,
      brand_logo_url: t.brand_logo_url || '',
      cover_image_url: t.cover_image_url || '',
      bio: t.bio || '',
      location: t.location || 'Arequipa, Perú',
      plan: 'standard',
      status: t.status || 'active',
      properties_limit: t.properties_limit || 50,
      subscription_cycle: t.subscription_cycle || 'mensual',
      subscription_price_pen: t.subscription_price_pen || PLAN_PRICE_PEN,
    });
    setIsAccountModalOpen(true);
  };

  const handleAccountFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.name.trim() || !accountForm.agent_name.trim() || !accountForm.email.trim()) return;

    const cleanUsername = (accountForm.username.trim() || accountForm.slug.trim() || accountForm.name)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    if (!cleanUsername) {
      showToast('Por favor especifica un nombre de usuario válido.');
      return;
    }

    if (!editingAccount && !accountForm.password.trim()) {
      showToast('Por favor especifica una contraseña para la cuenta.');
      return;
    }

    const cleanSlug = accountForm.slug.trim() || accountForm.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || cleanUsername;

    if (editingAccount) {
      const updatesPayload: any = {
        ...accountForm,
        slug: cleanSlug,
        username: cleanUsername,
      };
      if (accountForm.password.trim()) {
        updatesPayload.password = accountForm.password.trim();
      }
      await onUpdateTenantAccount(editingAccount.id, updatesPayload);
      showToast(`Cuenta "${accountForm.name}" actualizada con éxito.`);
    } else {
      const now = new Date();
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);

      await onCreateTenantAccount({
        ...accountForm,
        slug: cleanSlug,
        username: cleanUsername,
        password: accountForm.password.trim() || '123456',
        subscription_status: 'al_dia',
        subscription_start: now.toISOString().split('T')[0],
        subscription_end: nextMonth.toISOString().split('T')[0],
        next_billing_date: nextMonth.toISOString().split('T')[0],
        last_payment_date: now.toISOString().split('T')[0],
      });
      showToast(`Nueva Cuenta "${accountForm.name}" (Usuario: ${cleanUsername}) aprovisionada con éxito.`);
    }
    setIsAccountModalOpen(false);
  };

  // Handlers for Payments & Subscriptions
  const handleOpenPaymentModal = (t: Tenant) => {
    setSelectedTenantForPayment(t);
    const planCost = t.subscription_price_pen || PLAN_PRICE_PEN;
    setPaymentForm({
      monthsToAdd: 1,
      amount_pen: planCost,
      payment_method: 'transferencia_bcp',
      receipt_number: `BCP-OP-${Math.floor(100000 + Math.random() * 900000)}`,
      receipt_image_url: '',
      notes: 'Pago mensualidad Plan Único Creativa Bienes Raices (S/. 99.00/mes)',
      payment_date: new Date().toISOString().split('T')[0],
    });
    setIsPaymentModalOpen(true);
  };

  const handleMonthsChange = (months: number) => {
    if (!selectedTenantForPayment) return;
    const baseMonthly = selectedTenantForPayment.subscription_price_pen || PLAN_PRICE_PEN;
    let total = baseMonthly * months;
    if (months === 6) total = Math.round(total * 0.9); // 10% desc
    if (months === 12) total = Math.round(total * 0.8); // 20% desc

    setPaymentForm((prev) => ({
      ...prev,
      monthsToAdd: months,
      amount_pen: total,
    }));
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenantForPayment) return;

    const currentEndStr = selectedTenantForPayment.subscription_end || new Date().toISOString().split('T')[0];
    const currentEnd = new Date(currentEndStr);
    const now = new Date();

    const baseDate = currentEnd < now ? now : currentEnd;
    const newEnd = new Date(baseDate);
    newEnd.setMonth(newEnd.getMonth() + Number(paymentForm.monthsToAdd));
    const newEndStr = newEnd.toISOString().split('T')[0];

    const newPayment: SubscriptionPayment = {
      id: generateUUID(),
      tenant_id: selectedTenantForPayment.id,
      amount_pen: Number(paymentForm.amount_pen) || 0,
      period_start: baseDate.toISOString().split('T')[0],
      period_end: newEndStr,
      payment_date: paymentForm.payment_date,
      payment_method: paymentForm.payment_method,
      receipt_number: paymentForm.receipt_number.trim(),
      receipt_image_url: paymentForm.receipt_image_url || undefined,
      notes: paymentForm.notes.trim(),
      status: 'aprobado',
    };

    const existingHistory = selectedTenantForPayment.payment_history || [];

    await onUpdateTenantSubscription(
      selectedTenantForPayment.id,
      {
        subscription_status: 'al_dia',
        status: 'active', // Reactivar cuenta si estaba suspendida
        subscription_end: newEndStr,
        next_billing_date: newEndStr,
        last_payment_date: paymentForm.payment_date,
        payment_history: [newPayment, ...existingHistory],
      },
      newPayment
    );

    showToast(`¡Pago de ${formatPEN(newPayment.amount_pen)} registrado! Cuenta de ${selectedTenantForPayment.name} renovada hasta el ${newEndStr}.`);
    setIsPaymentModalOpen(false);
  };

  const handleOpenEditSubModal = (t: Tenant) => {
    setSelectedTenantForEditSub(t);
    const details = getSubscriptionDetails(t);
    setEditSubForm({
      subscription_status: details.status,
      subscription_cycle: t.subscription_cycle || 'mensual',
      subscription_price_pen: t.subscription_price_pen || PLAN_PRICE_PEN,
      subscription_start: t.subscription_start || new Date().toISOString().split('T')[0],
      subscription_end: t.subscription_end || details.formattedEnd || '',
    });
    setIsEditSubModalOpen(true);
  };

  const handleEditSubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenantForEditSub) return;

    await onUpdateTenantSubscription(selectedTenantForEditSub.id, {
      subscription_status: editSubForm.subscription_status,
      subscription_cycle: editSubForm.subscription_cycle,
      subscription_price_pen: Number(editSubForm.subscription_price_pen) || 0,
      subscription_start: editSubForm.subscription_start,
      subscription_end: editSubForm.subscription_end,
      next_billing_date: editSubForm.subscription_end,
      status: editSubForm.subscription_status === 'vencido' ? 'suspended' : 'active',
    });

    showToast(`Periodo de suscripción actualizado para "${selectedTenantForEditSub.name}".`);
    setIsEditSubModalOpen(false);
  };

  const handleToggleAccountStatus = async (t: Tenant) => {
    const newStatus: TenantStatus = (t.status || 'active') === 'active' ? 'suspended' : 'active';
    await onUpdateTenantAccount(t.id, { status: newStatus });
    showToast(`Cuenta "${t.name}" ahora está ${newStatus === 'active' ? '🟢 Activa' : '🔴 Suspendida'}.`);
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* Toast Flotante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0A192F] text-[#FFCD00] border-2 border-[#FFCD00] text-xs px-5 py-3 rounded-2xl flex items-center gap-3 shadow-2xl animate-in slide-in-from-bottom-3 duration-200 max-w-md">
          <div className="w-5 h-5 rounded-full bg-[#FFCD00] text-[#0A192F] flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
          <span className="font-bold text-white text-xs">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white p-1 ml-auto cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* 1. MASTER HEADER: SUPERADMIN GLOBAL */}
      {/* ============================================================== */}
      <div className="bg-[#0A192F] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-white/20 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#FFCD00]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-blue-600/25 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-[#FFCD00] text-[#0A192F] shadow-md shrink-0 flex items-center justify-center">
                <Crown className="w-5 h-5 fill-[#0A192F]" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-[#FFCD00]/40 text-[#FFCD00] text-[11px] sm:text-xs font-black tracking-wide">
                SUPERADMIN GLOBAL
              </span>
              <span className="text-[11px] sm:text-xs text-slate-300 font-mono truncate">
                Creativa Bienes Raices · 1 Cuenta = 1 Usuario
              </span>
            </div>

            <h1 className="text-xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
              Gestión Centralizada de Tenants y Pagos
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Administración exclusiva del Super Usuario. Cada inmobiliaria o corredor registrado cuenta con un solo usuario titular. El aislamiento total de cuentas garantiza que jamás se mezclen datos ni se alterne entre usuarios.
            </p>
          </div>

          {/* SuperAdmin Master Profile & Actions */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  setSuperAdminAvatarDraft(currentUser.avatar_url || DEFAULT_AVATARS[3]);
                  setIsSuperAdminAvatarModalOpen(true);
                }}
                title="Cambiar Avatar de Super Usuario (PC / Móvil)"
                className="flex items-center gap-2.5 sm:gap-3 bg-white/10 hover:bg-white/20 backdrop-blur-md px-3 sm:px-3.5 py-2 rounded-2xl border border-white/15 hover:border-[#FFCD00]/60 text-xs text-white transition cursor-pointer group"
              >
                <div className="relative w-8 h-8 rounded-full overflow-hidden ring-2 ring-[#FFCD00] shrink-0">
                  <img
                    src={currentUser.avatar_url || DEFAULT_AVATARS[3]}
                    alt={currentUser.full_name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 text-left">
                  <div className="font-bold text-white text-xs truncate">{currentUser.full_name}</div>
                  <div className="text-[10px] text-[#FFCD00] font-mono truncate">Super Usuario Maestro</div>
                </div>
                <Camera className="w-3.5 h-3.5 text-[#FFCD00] opacity-75 group-hover:opacity-100 shrink-0" />
              </button>
            )}

            <button
              onClick={handleOpenCreateAccount}
              className="flex-1 xs:flex-initial px-4 py-2.5 text-xs font-black bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-2xl transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer hover:scale-102 duration-200 min-h-[44px]"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Crear Nueva Cuenta</span>
            </button>

            {onLogout && (
              <button
                onClick={onLogout}
                className="p-2.5 text-slate-300 hover:text-red-400 hover:bg-white/10 rounded-2xl transition cursor-pointer border border-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
                title="Cerrar sesión SuperAdmin"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. PESTAÑAS MAESTRAS DE SUPERADMIN */}
      {/* ============================================================== */}
      <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 bg-slate-200/90 rounded-2xl w-full lg:max-w-3xl overflow-x-auto scrollbar-none shadow-inner">
        <button
          onClick={() => setActiveTab('accounts')}
          className={`flex-1 min-w-[135px] py-2.5 px-3 text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[42px] ${
            activeTab === 'accounts'
              ? 'bg-[#0A192F] text-[#FFCD00] font-black shadow-md'
              : 'text-slate-700 hover:text-slate-900 hover:bg-white/40'
          }`}
        >
          <Building2 className="w-4 h-4 shrink-0" />
          <span>Cuentas ({tenants.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`flex-1 min-w-[145px] py-2.5 px-3 text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[42px] ${
            activeTab === 'subscriptions'
              ? 'bg-[#0A192F] text-[#FFCD00] font-black shadow-md'
              : 'text-slate-700 hover:text-slate-900 hover:bg-white/40'
          }`}
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          <span>Periodos de Pago</span>
          {subStats.porVencer + subStats.vencido > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse ml-0.5" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('analysis')}
          className={`flex-1 min-w-[125px] py-2.5 px-3 text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[42px] ${
            activeTab === 'analysis'
              ? 'bg-[#0A192F] text-[#FFCD00] font-black shadow-md'
              : 'text-slate-700 hover:text-slate-900 hover:bg-white/40'
          }`}
        >
          <BarChart3 className="w-4 h-4 shrink-0" />
          <span>Análisis</span>
        </button>

        <button
          onClick={() => setActiveTab('metrics')}
          className={`flex-1 min-w-[135px] py-2.5 px-3 text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[42px] ${
            activeTab === 'metrics'
              ? 'bg-[#0A192F] text-[#FFCD00] font-black shadow-md'
              : 'text-slate-700 hover:text-slate-900 hover:bg-white/40'
          }`}
        >
          <TrendingUp className="w-4 h-4 shrink-0" />
          <span>Métricas Globales</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* PESTAÑA 1: CUENTAS DE USUARIOS / TENANTS (1 CUENTA = 1 USUARIO) */}
      {/* ============================================================== */}
      {activeTab === 'accounts' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Banner Explicativo de Regla de Negocio */}
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-xs text-amber-950">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-amber-900 block">
                Arquitectura de Cuenta Única (1 Cuenta = 1 Usuario Titular)
              </strong>
              <span>
                Cada registro corresponde estrictamente al usuario titular de su cuenta inmobiliaria. Las cuentas no tienen sub-usuarios ni alternancia de sesión. El SuperAdmin administra las cuentas de forma centralizada sin necesidad ni posibilidad de suplantar credenciales.
              </span>
            </div>
          </div>

          {/* Barra de Búsqueda y Filtros */}
          <div className="glass-card bg-white rounded-3xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por inmobiliaria, titular, slug o correo..."
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A192F] focus:bg-white transition font-medium"
              />
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex flex-wrap items-center gap-2">
              <div className="px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-bold flex items-center gap-1.5 min-h-[40px]">
                <span className="w-2 h-2 rounded-full bg-[#FFCD00] shrink-0" />
                <span className="truncate">Plan Único: S/. 99 / mes</span>
              </div>

              <select
                value={accountStatusFilter}
                onChange={(e) => setAccountStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-bold focus:ring-2 focus:ring-[#0A192F] min-h-[40px]"
              >
                <option value="todos">Todos los Estados</option>
                <option value="active">🟢 Cuentas Activas</option>
                <option value="suspended">🔴 Cuentas Suspendidas</option>
              </select>

              <button
                onClick={handleOpenCreateAccount}
                className="xs:col-span-2 sm:col-span-1 px-4 py-2 text-xs font-black bg-[#0A192F] text-[#FFCD00] hover:bg-[#15335b] rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs min-h-[40px]"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Crear Cuenta</span>
              </button>
            </div>
          </div>

          {/* Grid de Cuentas (1 cuenta = 1 usuario) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
            {filteredAccounts.map((t) => {
              const tenantProps = properties.filter((p) => p.tenant_id === t.id);
              const tenantValPEN = tenantProps.reduce((acc, p) => acc + (p.price_pen || 0), 0);
              const subDetails = getSubscriptionDetails(t);

              return (
                <div
                  key={t.id}
                  className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="p-4 sm:p-6 space-y-4">
                    {/* Header Card de la Cuenta */}
                    <div className="flex flex-col xs:flex-row items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <img
                            src={t.avatar_url}
                            alt={t.agent_name}
                            className="w-12 h-12 rounded-2xl object-cover border border-slate-200 ring-2 ring-[#FFCD00]/50"
                          />
                          {t.brand_logo_url && (
                            <div
                              title={`Logo de ${t.name}`}
                              className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-lg bg-white border border-slate-200 shadow-sm p-0.5 flex items-center justify-center overflow-hidden"
                            >
                              <img
                                src={t.brand_logo_url}
                                alt={`Logo ${t.name}`}
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-[#0A192F] text-sm leading-tight truncate">
                            {t.name}
                          </h3>
                          <span className="text-xs text-slate-700 font-bold block mt-0.5 truncate">
                            {t.agent_name} <span className="text-[10px] text-slate-400 font-normal">(Titular único)</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono block truncate">
                            {t.email}
                          </span>
                          <span className="text-[10px] font-mono text-[#0A192F] bg-slate-100 px-2 py-0.5 rounded-md inline-flex items-center gap-1 font-bold mt-1 border border-slate-200 max-w-full truncate">
                            <UserIcon className="w-2.5 h-2.5 text-[#0A192F] shrink-0" />
                            <span className="truncate">Usuario: <strong className="text-blue-700">{t.username || t.slug}</strong></span>
                          </span>
                        </div>
                      </div>

                      <div className="flex xs:flex-col items-center xs:items-end gap-1.5 xs:gap-1 shrink-0">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#FFCD00]/25 text-[#0A192F] border border-[#FFCD00]/40 whitespace-nowrap">
                          Plan Único · S/. 99/mes
                        </span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                          (t.status || 'active') === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {(t.status || 'active') === 'active' ? '● Cuenta Activa' : '● Suspendida'}
                        </span>
                      </div>
                    </div>

                    {/* Vigencia de Suscripción */}
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-[11px] font-bold">Vence:</span>
                        <span className="font-mono text-[10px] text-slate-800 font-bold">
                          {t.subscription_end || '2026-12-01'}
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${subDetails.badgeColor}`}>
                        {subDetails.label}
                      </span>
                    </div>

                    {/* Stats Consolidadas de la Cuenta */}
                    <div className="grid grid-cols-2 gap-2.5 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                      <div>
                        <span className="text-[9px] text-slate-400 block uppercase font-bold">Inmuebles Activos</span>
                        <span className="text-sm font-black text-[#0A192F] tabular-nums">
                          {tenantProps.length} <span className="text-[10px] text-slate-400 font-normal">/ {t.properties_limit || 25}</span>
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 block uppercase font-bold">Cartera Valorizada</span>
                        <span className="text-xs font-black text-emerald-700 tabular-nums block mt-0.5 truncate">
                          {formatPEN(tenantValPEN)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Acciones Administrativas de la Cuenta (SIN ALTERNAR NI ENTRAR) */}
                  <div className="p-3.5 sm:p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => handleOpenPaymentModal(t)}
                      className="px-3.5 py-2 text-xs font-black bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-xs min-h-[40px]"
                      title="Registrar pago y extender vigencia"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-[#0A192F]" />
                      <span>Registrar Pago</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {onSaveTenantLocations && (
                        <button
                          onClick={() => setTenantForLocations(t)}
                          className="p-2 text-slate-600 hover:text-[#0A192F] hover:bg-[#FFCD00]/30 rounded-xl transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                          title="Gestionar ciudades y distritos de esta cuenta"
                        >
                          <MapPin className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => handleOpenEditAccount(t)}
                        className="p-2 text-slate-600 hover:text-blue-700 hover:bg-slate-200 rounded-xl transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                        title="Modificar datos de la cuenta"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleToggleAccountStatus(t)}
                        className={`p-2 rounded-xl transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center ${
                          t.status === 'suspended'
                            ? 'text-emerald-700 hover:bg-emerald-100'
                            : 'text-amber-700 hover:bg-amber-100'
                        }`}
                        title={t.status === 'suspended' ? 'Reactivar acceso' : 'Suspender acceso'}
                      >
                        <Ban className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => setAccountToDelete(t)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-slate-200 rounded-xl transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                        title="Eliminar cuenta y datos"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 2: PERIODOS DE PAGO Y SUSCRIPCIÓN */}
      {/* ============================================================== */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Métricas de Facturación SaaS */}
          <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="glass-card bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">MRR Recurrente</span>
                <div className="w-9 h-9 rounded-xl bg-[#0A192F] text-[#FFCD00] flex items-center justify-center shadow-xs">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-[#0A192F] mt-2 tabular-nums">
                {formatPEN(mrrPEN)} <span className="text-xs text-slate-400 font-normal">/ mes</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Facturación proyectada de cuentas activas
              </div>
            </div>

            <div className="glass-card bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Suscripciones al Día</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-xs">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-2 tabular-nums">
                {subStats.alDia} <span className="text-xs text-slate-400 font-normal">cuentas</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Periodo vigente sin mora
              </div>
            </div>

            <div className="glass-card bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Por Vencer (&le; 7 días)</span>
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shadow-xs">
                  <Clock3 className="w-5 h-5" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-amber-700 mt-2 tabular-nums">
                {subStats.porVencer} <span className="text-xs text-slate-400 font-normal">cuentas</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Próximas al vencimiento
              </div>
            </div>

            <div className="glass-card bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Vencidas / En Mora</span>
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-800 flex items-center justify-center shadow-xs">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-rose-700 mt-2 tabular-nums">
                {subStats.vencido} <span className="text-xs text-slate-400 font-normal">en mora</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Acceso restringido por falta de pago
              </div>
            </div>
          </div>

          {/* Barra de Filtros */}
          <div className="glass-card bg-white rounded-3xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar suscripción por cuenta o titular..."
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A192F] focus:bg-white transition font-medium"
              />
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex items-center gap-2">
              <select
                value={subStatusFilter}
                onChange={(e) => setSubStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-bold focus:ring-2 focus:ring-[#0A192F] min-h-[40px]"
              >
                <option value="todos">Todos los Estados</option>
                <option value="al_dia">🟢 Al Día</option>
                <option value="por_vencer">🟡 Por Vencer</option>
                <option value="vencido">🔴 Vencido / En Mora</option>
              </select>

              <select
                value={subCycleFilter}
                onChange={(e) => setSubCycleFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-bold focus:ring-2 focus:ring-[#0A192F] min-h-[40px]"
              >
                <option value="todos">Todos los Ciclos</option>
                <option value="mensual">Ciclo Mensual</option>
                <option value="trimestral">Ciclo Trimestral</option>
                <option value="semestral">Ciclo Semestral</option>
                <option value="anual">Ciclo Anual</option>
              </select>
            </div>
          </div>

          {/* Tabla de Periodos de Pago por Cuenta (Cards en Móvil + Tabla en Desktop) */}
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
            {/* Vista Móvil en Tarjetas */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredSubscriptions.length === 0 ? (
                <div className="px-4 py-8 text-center text-slate-400 text-xs">
                  No hay suscripciones que coincidan con los filtros aplicados.
                </div>
              ) : (
                filteredSubscriptions.map((t) => {
                  const details = getSubscriptionDetails(t);
                  const monthlyRate = t.subscription_price_pen || PLAN_PRICE_PEN;
                  const hasPayments = t.payment_history && t.payment_history.length > 0;

                  return (
                    <div key={t.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={t.avatar_url}
                            alt={t.agent_name}
                            className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 ring-1 ring-[#FFCD00]"
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-[#0A192F] block text-xs truncate">
                              {t.name}
                            </span>
                            <span className="text-[11px] text-slate-500 block truncate">
                              {t.agent_name} · {t.phone}
                            </span>
                          </div>
                        </div>

                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${details.badgeColor}`}>
                          <Clock3 className="w-3 h-3" />
                          <span>{details.label}</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-[11px]">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Plan & Tarifa</span>
                          <span className="font-black text-[#0A192F] tabular-nums">
                            {formatPEN(monthlyRate)}
                          </span>{' '}
                          <span className="text-slate-400 text-[10px]">/ {t.subscription_cycle || 'mensual'}</span>
                        </div>
                        <div className="font-mono">
                          <span className="text-slate-400 block text-[10px] font-sans">Vigencia</span>
                          <span className="font-bold text-[#0A192F]">
                            {t.subscription_start || '2026-03-01'} &rarr; {t.subscription_end || '2026-04-01'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          (t.status || 'active') === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {(t.status || 'active') === 'active' ? '● Cuenta Activa' : '● Suspendida por Mora'}
                        </span>

                        {t.last_payment_date && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            Último pago: {t.last_payment_date}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          onClick={() => handleOpenPaymentModal(t)}
                          className="flex-1 px-3 py-2 text-xs font-black bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-xl transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5 min-h-[40px]"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#0A192F]" />
                          <span>Registrar Pago</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEditSubModal(t)}
                            className="p-2 text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-xl transition cursor-pointer border border-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center"
                            title="Modificar fechas de suscripción"
                          >
                            <CalendarRange className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              setSelectedTenantForReceipts(t);
                              setIsReceiptsModalOpen(true);
                            }}
                            className={`p-2 rounded-xl transition cursor-pointer border border-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center ${
                              hasPayments
                                ? 'text-blue-600 hover:bg-blue-50'
                                : 'text-slate-400 hover:bg-slate-100'
                            }`}
                            title="Ver comprobantes y pagos anteriores"
                          >
                            <Receipt className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleToggleAccountStatus(t)}
                            className={`p-2 rounded-xl transition cursor-pointer border border-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center ${
                              t.status === 'suspended'
                                ? 'text-emerald-600 hover:bg-emerald-50'
                                : 'text-rose-500 hover:bg-rose-50'
                            }`}
                            title={t.status === 'suspended' ? 'Reactivar cuenta' : 'Suspender por falta de pago'}
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Vista Desktop en Tabla */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5">Cuenta & Titular</th>
                    <th className="px-5 py-3.5">Plan & Tarifa</th>
                    <th className="px-5 py-3.5">Periodo Vigente</th>
                    <th className="px-5 py-3.5">Días Restantes</th>
                    <th className="px-5 py-3.5">Estado Suscripción</th>
                    <th className="px-5 py-3.5 text-right">Gestión de Cobro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredSubscriptions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                        No hay suscripciones que coincidan con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredSubscriptions.map((t) => {
                      const details = getSubscriptionDetails(t);
                      const monthlyRate = t.subscription_price_pen || PLAN_PRICE_PEN;
                      const hasPayments = t.payment_history && t.payment_history.length > 0;

                      return (
                        <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <img
                                src={t.avatar_url}
                                alt={t.agent_name}
                                className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 ring-1 ring-[#FFCD00]"
                              />
                              <div>
                                <span className="font-bold text-[#0A192F] block text-xs">
                                  {t.name}
                                </span>
                                <span className="text-[11px] text-slate-500 block">
                                  {t.agent_name} · {t.phone}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="space-y-0.5">
                              <span className="font-black text-[#0A192F] block tabular-nums text-xs">
                                {formatPEN(monthlyRate)}
                                <span className="text-[10px] text-slate-400 font-normal"> / {t.subscription_cycle || 'mensual'}</span>
                              </span>
                              <span className="text-[10px] uppercase font-bold text-[#0A192F] bg-[#FFCD00]/25 px-1.5 py-0.5 rounded border border-[#FFCD00]/40">
                                Plan Único (S/. 99)
                              </span>
                            </div>
                          </td>

                          <td className="px-5 py-3.5 font-mono text-xs">
                            <div className="space-y-0.5">
                              <div className="text-slate-500 text-[10px]">
                                Inicio: {t.subscription_start || '2026-03-01'}
                              </div>
                              <div className="font-bold text-[#0A192F]">
                                Fin: {t.subscription_end || '2026-04-01'}
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${details.badgeColor}`}>
                              <Clock3 className="w-3 h-3" />
                              <span>{details.label}</span>
                            </span>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="space-y-1">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                (t.status || 'active') === 'active'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {(t.status || 'active') === 'active' ? '● Cuenta Activa' : '● Suspendida por Mora'}
                              </span>

                              {t.last_payment_date && (
                                <span className="text-[10px] text-slate-400 block font-mono">
                                  Último pago: {t.last_payment_date}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenPaymentModal(t)}
                                className="px-3 py-1.5 text-xs font-black bg-[#FFCD00] hover:bg-[#E6B800] text-[#0A192F] rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1"
                                title="Registrar pago y extender periodo"
                              >
                                <CreditCard className="w-3.5 h-3.5 text-[#0A192F]" />
                                <span>Registrar Pago</span>
                              </button>

                              <button
                                onClick={() => handleOpenEditSubModal(t)}
                                className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                                title="Modificar fechas de suscripción"
                              >
                                <CalendarRange className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => {
                                  setSelectedTenantForReceipts(t);
                                  setIsReceiptsModalOpen(true);
                                }}
                                className={`p-1.5 rounded-lg transition cursor-pointer ${
                                  hasPayments
                                    ? 'text-blue-600 hover:bg-blue-50'
                                    : 'text-slate-400 hover:bg-slate-100'
                                }`}
                                title="Ver comprobantes y pagos anteriores"
                              >
                                <Receipt className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleToggleAccountStatus(t)}
                                className={`p-1.5 rounded-lg transition cursor-pointer ${
                                  t.status === 'suspended'
                                    ? 'text-emerald-600 hover:bg-emerald-50'
                                    : 'text-rose-500 hover:bg-rose-50'
                                }`}
                                title={t.status === 'suspended' ? 'Reactivar cuenta' : 'Suspender por falta de pago'}
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 3: ANÁLISIS GLOBAL MULTI-TENANT */}
      {/* ============================================================== */}
      {activeTab === 'analysis' && (
        <AnalisisView
          mode="global"
          tenants={tenants}
          properties={properties}
          leads={leads}
          appointments={appointments}
        />
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 4: MÉTRICAS GLOBALES & AUDITORÍA RLS */}
      {/* ============================================================== */}
      {activeTab === 'metrics' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Aislamiento RLS en PostgreSQL
                  </h3>
                  <span className="text-xs text-slate-500">
                    Row Level Security estricto: 1 Usuario = 1 Cuenta
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Cada usuario tiene acceso exclusivo a su identificador <code className="text-[#0A192F] font-bold">tenant_id</code>. Las políticas PostgreSQL RLS prohíben estrictamente el cruce de datos o alternancia entre cuentas ajenas.
              </p>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-500">Cuentas Inmobiliarias Aisladas:</span>
                  <span className="font-bold text-[#0A192F]">{tenants.length} cuentas</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-500">Aislamiento por Consulta:</span>
                  <span className="font-bold text-emerald-600">WHERE tenant_id = auth_account_id()</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                  <TrendingUp className="w-5 h-5 text-blue-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Inventario Global en Arequipa
                  </h3>
                  <span className="text-xs text-slate-500">
                    Consolidado de todas las cuentas activas
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Inmuebles</span>
                  <span className="text-xl font-black text-[#0A192F] tabular-nums">{totalPropertiesCount}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Valor Consolidado</span>
                  <span className="text-sm font-black text-emerald-700 tabular-nums">{formatPEN(totalPortfolioValuePEN)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: REGISTRAR PAGO Y RENOVAR PERIODO DE SUSCRIPCIÓN */}
      {/* ============================================================== */}
      {isPaymentModalOpen && selectedTenantForPayment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in fade-in zoom-in-95">
            <div className="px-4 sm:px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between gap-2 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#FFCD00] text-[#0A192F] flex items-center justify-center font-bold shrink-0">
                  <CreditCard className="w-4 h-4 text-[#0A192F]" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm sm:text-base text-white truncate">
                    Registrar Pago de Suscripción
                  </h3>
                  <p className="text-[11px] text-slate-300 truncate">
                    Cuenta: <span className="text-[#FFCD00] font-bold">{selectedTenantForPayment.name}</span> ({selectedTenantForPayment.agent_name})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Plan de Suscripción</span>
                  <span className="font-bold text-[#0A192F]">Plan Único Inmobiliario</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Tarifa Mensual</span>
                  <span className="font-black text-[#0A192F] bg-[#FFCD00] px-2 py-0.5 rounded">
                    S/. 99.00
                  </span>
                </div>
              </div>

              {/* Selector de Periodo a Extender */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Periodo a Renovar / Extender *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { months: 1, label: '+1 Mes', desc: 'Mensual' },
                    { months: 3, label: '+3 Meses', desc: 'Trimestre' },
                    { months: 6, label: '+6 Meses', desc: 'Semestre (-10%)' },
                    { months: 12, label: '+1 Año', desc: 'Anual (-20%)' },
                  ].map((p) => (
                    <button
                      key={p.months}
                      type="button"
                      onClick={() => handleMonthsChange(p.months)}
                      className={`p-2.5 rounded-xl border text-center transition cursor-pointer min-h-[54px] ${
                        paymentForm.monthsToAdd === p.months
                          ? 'border-[#0A192F] bg-[#0A192F] text-[#FFCD00] font-bold shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-black">{p.label}</div>
                      <div className="text-[9px] text-slate-400 leading-tight">{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Monto Cobrado (Soles PEN) *
                  </label>
                  <div className="relative">
                    <span className="text-xs font-bold text-slate-400 absolute left-3 top-1/2 -translate-y-1/2">S/.</span>
                    <input
                      type="number"
                      required
                      min={0}
                      value={paymentForm.amount_pen}
                      onChange={(e) => setPaymentForm({ ...paymentForm, amount_pen: Number(e.target.value) })}
                      className="w-full pl-8 pr-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Fecha del Pago *
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentForm.payment_date}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Método de Pago
                  </label>
                  <select
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as any })}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-white font-medium"
                  >
                    <option value="transferencia_bcp">🏦 Transferencia BCP / Yape</option>
                    <option value="yape_plin">📱 Yape / Plin</option>
                    <option value="tarjeta">💳 Tarjeta Débito / Crédito</option>
                    <option value="factura_sunat">🧾 Factura Electrónica SUNAT</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    N° de Operación / Recibo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: BCP-OP-884920"
                    value={paymentForm.receipt_number}
                    onChange={(e) => setPaymentForm({ ...paymentForm, receipt_number: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Notas de Facturación
                </label>
                <input
                  type="text"
                  placeholder="Detalles del depósito o cliente..."
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl"
                />
              </div>

              <ImageUploadControl
                label="Comprobante / Captura de Pago (Opcional)"
                helperText="Sube la foto del voucher o captura de Yape/Plin desde tu PC o cámara del celular."
                value={paymentForm.receipt_image_url}
                onChange={(url) => setPaymentForm({ ...paymentForm, receipt_image_url: url })}
                purpose="receipt"
                cameraFacing="environment"
                allowRemove={true}
                emptyPlaceholder="Sin voucher adjunto"
                compact={true}
              />

              <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[42px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-black bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#FFCD00]" />
                  <span>Confirmar y Renovar Periodo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: AJUSTAR MANUALMENTE PERIODO DE SUSCRIPCIÓN */}
      {/* ============================================================== */}
      {isEditSubModalOpen && selectedTenantForEditSub && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in fade-in zoom-in-95">
            <div className="px-4 sm:px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between gap-2 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <CalendarRange className="w-4 h-4 text-[#FFCD00] shrink-0" />
                <h3 className="font-black text-sm text-white truncate">
                  Ajustar Periodo de Suscripción
                </h3>
              </div>
              <button
                onClick={() => setIsEditSubModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Estado de Suscripción</label>
                <select
                  value={editSubForm.subscription_status}
                  onChange={(e) => setEditSubForm({ ...editSubForm, subscription_status: e.target.value as any })}
                  className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-white font-medium"
                >
                  <option value="al_dia">🟢 Al Día (Vigente)</option>
                  <option value="por_vencer">🟡 Por Vencer</option>
                  <option value="vencido">🔴 Vencido / En Mora</option>
                  <option value="gracia">🟠 En Período de Gracia</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Fecha Inicio</label>
                  <input
                    type="date"
                    required
                    value={editSubForm.subscription_start}
                    onChange={(e) => setEditSubForm({ ...editSubForm, subscription_start: e.target.value })}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Fecha Fin / Vence</label>
                  <input
                    type="date"
                    required
                    value={editSubForm.subscription_end}
                    onChange={(e) => setEditSubForm({ ...editSubForm, subscription_end: e.target.value })}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Ciclo de Facturación</label>
                  <select
                    value={editSubForm.subscription_cycle}
                    onChange={(e) => setEditSubForm({ ...editSubForm, subscription_cycle: e.target.value as any })}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-white font-medium"
                  >
                    <option value="mensual">Mensual</option>
                    <option value="trimestral">Trimestral</option>
                    <option value="semestral">Semestral</option>
                    <option value="anual">Anual</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Tarifa Mensual (PEN)</label>
                  <input
                    type="number"
                    min={0}
                    value={editSubForm.subscription_price_pen}
                    onChange={(e) => setEditSubForm({ ...editSubForm, subscription_price_pen: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditSubModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[42px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-black bg-[#0A192F] text-[#FFCD00] rounded-xl transition cursor-pointer shadow-md min-h-[44px]"
                >
                  Guardar Periodo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: HISTORIAL DE RECIBOS Y COMPROBANTES */}
      {/* ============================================================== */}
      {isReceiptsModalOpen && selectedTenantForReceipts && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in fade-in zoom-in-95">
            <div className="px-4 sm:px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between gap-2 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Receipt className="w-4 h-4 text-[#FFCD00] shrink-0" />
                <h3 className="font-black text-sm text-white truncate">
                  Historial de Pagos · {selectedTenantForReceipts.name}
                </h3>
              </div>
              <button
                onClick={() => setIsReceiptsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 flex-1 overflow-y-auto">
              {(!selectedTenantForReceipts.payment_history || selectedTenantForReceipts.payment_history.length === 0) ? (
                <div className="text-center py-8 text-slate-400 text-xs">
                  No hay comprobantes de pago registrados para esta cuenta.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedTenantForReceipts.payment_history.map((pay) => (
                    <div
                      key={pay.id}
                      className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col xs:flex-row xs:items-center justify-between gap-2.5 text-xs"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {pay.receipt_image_url && (
                          <button
                            type="button"
                            onClick={() => setZoomedReceiptImage(pay.receipt_image_url!)}
                            title="Ver comprobante adjunto"
                            className="w-12 h-12 rounded-xl overflow-hidden border border-slate-300 shrink-0 cursor-pointer hover:ring-2 hover:ring-[#FFCD00] transition"
                          >
                            <img
                              src={pay.receipt_image_url}
                              alt={`Comprobante ${pay.receipt_number}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        )}
                        <div className="space-y-0.5 min-w-0">
                          <div className="font-bold text-[#0A192F] flex flex-wrap items-center gap-2">
                            <span>{pay.receipt_number}</span>
                            <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                              {pay.status}
                            </span>
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            Vigencia: {pay.period_start} &rarr; {pay.period_end}
                          </div>
                          {pay.notes && (
                            <div className="text-slate-400 text-[10px] italic">
                              "{pay.notes}"
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="xs:text-right shrink-0">
                        <div className="text-sm font-black text-emerald-700 tabular-nums">
                          {formatPEN(pay.amount_pen)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {pay.payment_date}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
              <button
                onClick={() => setIsReceiptsModalOpen(false)}
                className="px-4 py-2.5 text-xs font-bold bg-[#0A192F] text-white rounded-xl cursor-pointer min-h-[42px]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: CREAR / EDITAR CUENTA (TENANT == USUARIO) */}
      {/* ============================================================== */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in fade-in zoom-in-95">
            <div className="px-4 sm:px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between gap-2 border-b border-slate-800 shrink-0">
              <h3 className="font-black text-sm sm:text-base text-white truncate">
                {editingAccount ? 'Modificar Cuenta de Usuario (Tenant)' : 'Crear Nueva Cuenta de Usuario (Tenant)'}
              </h3>
              <button
                onClick={() => setIsAccountModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAccountFormSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nombre de la Inmobiliaria / Marca *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Arequipa Prime Bienes Raíces"
                    value={accountForm.name}
                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Slug URL Catálogo *</label>
                  <input
                    type="text"
                    placeholder="arequipa-prime"
                    value={accountForm.slug}
                    onChange={(e) => setAccountForm({ ...accountForm, slug: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nombre del Usuario Titular *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Valeria Mendoza"
                    value={accountForm.agent_name}
                    onChange={(e) => setAccountForm({ ...accountForm, agent_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    placeholder="titular@inmobiliaria.pe"
                    value={accountForm.email}
                    onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              {/* Credenciales de Acceso Exclusivas (Usuario y Contraseña) */}
              <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#0A192F]">
                  <Lock className="w-4 h-4 text-[#FFCD00] shrink-0" />
                  <span>Credenciales de Acceso al Sistema</span>
                  <span className="text-[10px] text-slate-500 font-normal">
                    (Nombre de usuario y clave para ingresar)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Nombre de Usuario (Login) *
                    </label>
                    <div className="relative">
                      <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="Ej: valeria, carlos, juanperez"
                        value={accountForm.username}
                        onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, '') })}
                        className="w-full pl-9 pr-3 py-2.5 text-xs border border-slate-200 rounded-xl font-mono text-slate-900 bg-white focus:ring-2 focus:ring-[#0A192F]"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">Minúsculas, sin espacios (ej: valeria)</span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Contraseña de Acceso *
                    </label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showModalPassword ? 'text' : 'password'}
                        required={!editingAccount}
                        placeholder={editingAccount ? 'Dejar en blanco para mantener actual' : 'Ej: 0987654321'}
                        value={accountForm.password}
                        onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                        className="w-full pl-9 pr-9 py-2.5 text-xs border border-slate-200 rounded-xl font-mono text-slate-900 bg-white focus:ring-2 focus:ring-[#0A192F]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowModalPassword(!showModalPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                        title={showModalPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                      >
                        {showModalPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {editingAccount ? 'Opcional si no deseas cambiarla' : 'Requerida para la cuenta'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Teléfono WhatsApp</label>
                  <input
                    type="text"
                    value={accountForm.phone}
                    onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Plan de Suscripción</label>
                  <div className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 font-bold text-slate-800 flex items-center justify-between gap-2">
                    <span className="truncate">Plan Único</span>
                    <span className="font-mono text-[#0A192F] bg-[#FFCD00] px-2 py-0.5 rounded font-black shrink-0">
                      S/. 99/mes
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Estado de Acceso</label>
                  <select
                    value={accountForm.status}
                    onChange={(e) => setAccountForm({ ...accountForm, status: e.target.value as TenantStatus })}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-white font-medium"
                  >
                    <option value="active">🟢 Activa</option>
                    <option value="suspended">🔴 Suspendida</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">Ciudad / Ubicación Principal</label>
                  {editingAccount && onSaveTenantLocations && (
                    <button
                      type="button"
                      onClick={() => setTenantForLocations(editingAccount)}
                      className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Editar ciudades y distritos</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Ej: Arequipa, Perú o Lima, Perú"
                  value={accountForm.location}
                  onChange={(e) => setAccountForm({ ...accountForm, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Biografía / Perfil Comercial</label>
                <textarea
                  rows={2}
                  placeholder="Especialistas en inmuebles de lujo en Cayma y Yanahuara..."
                  value={accountForm.bio}
                  onChange={(e) => setAccountForm({ ...accountForm, bio: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl"
                />
              </div>

              {/* Sección de Carga de Imágenes desde PC y Móvil: Avatar, Logo y Portada */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#0A192F]">
                  <ImageIcon className="w-4 h-4 text-[#FFCD00]" />
                  <span>Imágenes de la Cuenta (PC y Móvil)</span>
                </div>

                <ImageUploadControl
                  label="Avatar / Foto del Titular"
                  helperText="Sube desde tu PC o toma una foto desde el celular."
                  value={accountForm.avatar_url}
                  onChange={(url) => setAccountForm({ ...accountForm, avatar_url: url })}
                  purpose="avatar"
                  cameraFacing="user"
                  presets={DEFAULT_AVATARS.map((url, idx) => ({
                    label: `Perfil ${idx + 1}`,
                    url,
                  }))}
                  allowRemove={false}
                  compact={true}
                />

                <ImageUploadControl
                  label="Logo de la Inmobiliaria (Opcional)"
                  helperText="Soporta PNG transparente desde PC o galería móvil."
                  value={accountForm.brand_logo_url}
                  onChange={(url) => setAccountForm({ ...accountForm, brand_logo_url: url })}
                  purpose="logo"
                  cameraFacing="environment"
                  allowRemove={true}
                  emptyPlaceholder="Sin logo"
                  compact={true}
                />

                <ImageUploadControl
                  label="Banner / Portada Web Pública (Opcional)"
                  helperText="Imagen horizontal para la cabecera pública de esta agencia."
                  value={accountForm.cover_image_url}
                  onChange={(url) => setAccountForm({ ...accountForm, cover_image_url: url })}
                  purpose="banner"
                  cameraFacing="environment"
                  allowRemove={true}
                  emptyPlaceholder="Sin portada"
                  compact={true}
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[42px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-black bg-[#0A192F] hover:bg-[#15335b] text-[#FFCD00] rounded-xl transition cursor-pointer shadow-md min-h-[44px]"
                >
                  {editingAccount ? 'Guardar Cambios' : 'Aprovisionar Cuenta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: CONFIRMAR ELIMINACIÓN DE CUENTA */}
      {/* ============================================================== */}
      {accountToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base">
                ¿Eliminar Cuenta de Usuario?
              </h3>
              <p className="text-xs text-slate-500">
                ¿Estás seguro de eliminar <strong className="text-slate-900">{accountToDelete.name}</strong> ({accountToDelete.agent_name})? Se eliminará su acceso y todos sus inmuebles asociados.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAccountToDelete(null)}
                className="flex-1 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const aid = accountToDelete.id;
                  const aname = accountToDelete.name;
                  setAccountToDelete(null);
                  await onDeleteTenantAccount(aid);
                  showToast(`Cuenta "${aname}" eliminada con éxito.`);
                }}
                className="flex-1 py-2 text-xs font-black bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition cursor-pointer shadow-md"
              >
                Eliminar Cuenta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: AVATAR DE SUPER USUARIO (PC Y MÓVIL) */}
      {/* ============================================================== */}
      {isSuperAdminAvatarModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in fade-in zoom-in-95">
            <div className="px-4 sm:px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between gap-2 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Crown className="w-4 h-4 text-[#FFCD00] shrink-0" />
                <h3 className="font-black text-sm text-white truncate">
                  Avatar de Super Usuario
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSuperAdminAvatarModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <ImageUploadControl
                label="Foto de Perfil / Avatar del Super Usuario"
                helperText="Sube una imagen desde tu PC o toma una foto desde tu dispositivo móvil."
                value={superAdminAvatarDraft}
                onChange={setSuperAdminAvatarDraft}
                purpose="avatar"
                cameraFacing="user"
                presets={DEFAULT_AVATARS.map((url, idx) => ({
                  label: `Avatar ${idx + 1}`,
                  url,
                }))}
                allowRemove={false}
              />

              <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsSuperAdminAvatarModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[42px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSuperAdminAvatar?.(superAdminAvatarDraft);
                    setIsSuperAdminAvatarModalOpen(false);
                    showToast('Avatar de Super Usuario actualizado con éxito.');
                  }}
                  className="px-5 py-2.5 text-xs font-black bg-[#0A192F] text-[#FFCD00] rounded-xl transition cursor-pointer shadow-md min-h-[44px]"
                >
                  Guardar Avatar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 7: VISTA AMPLIADA DE COMPROBANTE DE PAGO */}
      {/* ============================================================== */}
      {zoomedReceiptImage && (
        <div
          onClick={() => setZoomedReceiptImage(null)}
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200 cursor-default"
          >
            <div className="px-4 py-3 bg-[#0A192F] text-white flex items-center justify-between">
              <span className="text-xs font-black">Comprobante de Pago Adjunto</span>
              <button
                type="button"
                onClick={() => setZoomedReceiptImage(null)}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-slate-100 flex items-center justify-center max-h-[75dvh]">
              <img
                src={zoomedReceiptImage}
                alt="Comprobante de Pago"
                className="max-w-full max-h-[70dvh] object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 8: GESTIÓN DE UBICACIONES (CIUDADES Y DISTRITOS) POR TENANT */}
      {/* ============================================================== */}
      {tenantForLocations && onSaveTenantLocations && (
        <LocationsManagerModal
          isOpen={Boolean(tenantForLocations)}
          onClose={() => setTenantForLocations(null)}
          tenant={tenants.find((t) => t.id === tenantForLocations.id) || tenantForLocations}
          properties={properties}
          onSave={async (tid, locs, opts) => {
            await onSaveTenantLocations(tid, locs, opts);
            if (editingAccount && editingAccount.id === tid && opts?.primaryCity) {
              setAccountForm((prev) => ({ ...prev, location: opts.primaryCity! }));
            }
            showToast('Ciudades y distritos actualizados con éxito.');
          }}
        />
      )}
    </div>
  );
};
