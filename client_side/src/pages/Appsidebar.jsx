import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Building2,
  Users,
  TrendingUp,
  CalendarCheck,
  Mountain,
  Wallet,
  BadgeDollarSign,
  CreditCard,
  FileText,
  Download,
  UserCog,
  Shield,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
  Moon,
  Sun,
  Handshake,
  Search,
} from 'lucide-react'
import { useAuth } from '../context/authStore'
import { useLanguage } from '../context/LanguageContext'
import { useOwnerManagerScope } from '../context/OwnerManagerScope'
import { useTheme } from '../context/ThemeContext'

const nav = [
  { to: '/dashboard', label: 'navigation.dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN'] }, { to: '/companies', label: 'navigation.companies', icon: Building2, roles: ['SUPER_ADMIN'] }, { to: '/owners', label: 'navigation.owners', icon: UserCog, roles: ['SUPER_ADMIN'] }, { to: '/admins', label: 'navigation.admins', icon: Shield, roles: ['SUPER_ADMIN'] }, { to: '/owner/dashboard', label: 'navigation.dashboard', icon: LayoutDashboard, roles: ['OWNER'] }, { to: '/manager/dashboard', label: 'navigation.dashboard', icon: LayoutDashboard, roles: ['MANAGER'] }, { to: '/accountant/dashboard', label: 'navigation.dashboard', icon: LayoutDashboard, roles: ['ACCOUNTANT'] }, { to: '/search', label: 'common.search', icon: Search, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/mines', label: 'navigation.mines', icon: Building2, roles: ['OWNER'] }, { to: '/departments', label: 'navigation.departments', icon: Building2, roles: ['OWNER'] }, { to: '/positions', label: 'navigation.positions', icon: TrendingUp, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/attendance', label: 'navigation.attendance', icon: CalendarCheck, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/production', label: 'navigation.production', icon: Mountain, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/food-supplies', label: 'navigation.foodSupplies', icon: BadgeDollarSign, roles: ['OWNER', 'MANAGER', 'FOOD_SUPPLIER'] }, { to: '/worker-consumptions', label: 'navigation.workerItems', icon: CreditCard, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/expenses', label: 'navigation.expenses', icon: BadgeDollarSign, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/workers', label: 'navigation.workers', icon: Users, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/flexible-work', label: 'navigation.flexibleWork', icon: Wallet, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/payroll', label: 'navigation.payroll', icon: Wallet, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/advances', label: 'navigation.advances', icon: BadgeDollarSign, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/payments', label: 'navigation.payments', icon: CreditCard, roles: ['OWNER'] }, { to: '/payment-proof', label: 'navigation.paymentProof', icon: Shield, roles: ['OWNER'] }, { to: '/owner-direct-workers', label: 'navigation.ownerDirectWorkers', icon: Handshake, roles: ['OWNER'] }, { to: '/notifications', label: 'navigation.notifications', icon: FileText, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/reports', label: 'navigation.reports', icon: FileText, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/downloads', label: 'navigation.downloads', icon: Download, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT', 'FOOD_SUPPLIER'] }, { to: '/managers', label: 'navigation.managers', icon: UserCog, roles: ['OWNER'] }, { to: '/accountants', label: 'navigation.accountants', icon: Users, roles: ['OWNER'] }, { to: '/roles', label: 'navigation.roles', icon: Shield, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] }, { to: '/settings', label: 'navigation.settings', icon: Shield, roles: ['SUPER_ADMIN', 'OWNER'] },
  { to: '/monthly-staff', label: 'navigation.monthlyStaff', icon: Wallet, roles: ['OWNER', 'MANAGER'] },
  { to: '/night-shifts', label: 'navigation.nightShifts', icon: Moon, roles: ['OWNER'] },
  { to: '/operational-summary', label: 'navigation.operationalSummary', icon: FileText, roles: ['OWNER', 'MANAGER', 'ACCOUNTANT'] },
]

export default function AppSidebar() {
  const [collapsed, setCollapsed] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const { managerId, managers, setManagerId } = useOwnerManagerScope()

  useEffect(() => {
    const keepCompactOnMobile = () => {
      if (window.innerWidth < 768) setCollapsed(true)
    }
    window.addEventListener('resize', keepCompactOnMobile)
    return () => window.removeEventListener('resize', keepCompactOnMobile)
  }, [])

  if (!user) return null

  const ownerName = user.employees
    ? `${user.employees.first_name} ${user.employees.last_name}`
    : user.username

  const initials = ownerName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleLogout = () => {
    logout()
    navigate(user.role_name === 'OWNER' ? '/owner/login' : '/login')
  }

  const visibleNav = nav.filter((item) => item.roles.includes(user.role_name))

  return (
    <aside
      className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 ${
        collapsed ? 'w-[76px]' : 'w-64'
      }`}
    >
      {/* Brand */}
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-4">
        <div className="flex h-9 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-amber-100 bg-white">
          <img src="/logo.png" alt="C.M.K Gatsibo" className="h-full w-full object-contain" />
        </div>
        {!collapsed && (
          <div className="flex flex-col leading-tight">
            <span className="text-base font-semibold tracking-tight text-slate-900">C.M.K Gatsibo</span>
            <span className="text-[10px] uppercase tracking-widest text-slate-400">Mining Operations</span>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {user.role_name === 'OWNER' && !collapsed && (
          <label className="mb-4 block px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{t('navigation.managerScope')}
            <select value={managerId} onChange={(event) => setManagerId(event.target.value)} className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2 py-2 text-sm normal-case text-slate-700">
              <option value="">{t('navigation.allManagers')}</option>
              {managers.map((manager) => <option key={manager.user_id} value={manager.user_id}>{manager.name}</option>)}
            </select>
          </label>
        )}
        {!collapsed && (
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t('navigation.workspace')}
          </p>
        )}
        <ul className="space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon
            const active =
              location.pathname === item.to || location.pathname.startsWith(item.to + '/')
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  title={collapsed ? t(item.label) : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon size={18} className="shrink-0" />
                  {!collapsed && <span>{t(item.label)}</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="mx-3 mb-2 flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
      >
        {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
        {!collapsed && <span>{t('navigation.collapse')}</span>}
      </button>

      <button
        type="button"
        onClick={toggleTheme}
        title={theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}
        aria-label={theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}
        className="mx-3 mb-2 flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
      >
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        {!collapsed && <span>{theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}</span>}
      </button>

      {!collapsed && (
        <div className="mx-3 mb-3 grid grid-cols-3 rounded-lg border border-slate-200 p-1 text-xs font-medium">
          <button onClick={() => setLanguage('en')} className={`flex-1 rounded-md px-2 py-1.5 ${language === 'en' ? 'bg-amber-100 text-amber-800' : 'text-slate-500'}`}>EN</button>
          <button onClick={() => setLanguage('rw')} className={`flex-1 rounded-md px-2 py-1.5 ${language === 'rw' ? 'bg-amber-100 text-amber-800' : 'text-slate-500'}`}>RW</button>
          <button onClick={() => setLanguage('fr')} className={`flex-1 rounded-md px-2 py-1.5 ${language === 'fr' ? 'bg-amber-100 text-amber-800' : 'text-slate-500'}`}>FR</button>
        </div>
      )}

      {/* Footer / user */}
      <div className="border-t border-slate-200 px-3 py-3">
        <div className="flex items-center gap-2 px-1 py-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-semibold text-amber-700">
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-slate-800">{ownerName}</div>
              <div className="truncate text-xs capitalize text-slate-400">
                {user.role_name?.toLowerCase().replace('_', ' ')}
              </div>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={handleLogout}
              aria-label={t('common.signOut')}
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            onClick={handleLogout}
            aria-label={t('common.signOut')}
            className="mt-2 flex w-full items-center justify-center rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </aside>
  )
}
