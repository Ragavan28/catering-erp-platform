import React, { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  UtensilsCrossed,
  CalendarDays,
  BookOpen,
  ChefHat,
  Package,
  ShoppingCart,
  Users,
  Receipt,
  FileText,
  Wallet,
  BarChart3,
  Sparkles,
  GitBranch,
  Sliders,
  Boxes,
  ShieldCheck,
  Settings,
  Bell,
  Search,
  Moon,
  Sun,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useErp } from '@/data/erp-context';
import { useAuth } from '@/data/auth-context';
import { Badge } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';

const NAV_GROUPS = [
  {
    title: 'Core Operations',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard },
      { label: 'Companies', to: '/companies', icon: Building2 },
      { label: 'Menu Timetable', to: '/menus', icon: UtensilsCrossed },
      { label: 'Meal Planning', to: '/meal-planning', icon: CalendarDays },
      { label: 'Recipes', to: '/recipes', icon: BookOpen },
      { label: 'Kitchen', to: '/kitchen', icon: ChefHat },
    ],
  },
  {
    title: 'Supply & Workforce',
    items: [
      { label: 'Inventory', to: '/inventory', icon: Package },
      { label: 'Purchase', to: '/purchase', icon: ShoppingCart },
      { label: 'Employees', to: '/employees', icon: Users },
      { label: 'Expenses', to: '/expenses', icon: Receipt },
    ],
  },
  {
    title: 'Finance & BI',
    items: [
      { label: 'Billing', to: '/billing', icon: FileText },
      { label: 'Payments', to: '/payments', icon: Wallet },
      { label: 'Reports', to: '/reports', icon: BarChart3 },
    ],
  },
  {
    title: 'AI & Platform Studio',
    items: [
      { label: 'AI Assistant', to: '/ai-assistant', icon: Sparkles },
      { label: 'Workflow Designer', to: '/workflows', icon: GitBranch },
      { label: 'Configuration Studio', to: '/config-studio', icon: Sliders },
      { label: 'Module Registry', to: '/module-registry', icon: Boxes },
      { label: 'Audit Logs', to: '/audit-logs', icon: ShieldCheck },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const { darkMode, toggleDarkMode, notifications, markAllNotificationsRead, settings, companies, foodItems, recipes, inventory } = useErp();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const initials = (user?.name ?? 'RS')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ label: string; sub: string; to: string }> = [];
    for (const c of companies) {
      if (c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)) {
        results.push({ label: c.name, sub: `Company · ${c.code}`, to: `/menus?companyId=${c.id}` });
      }
    }
    for (const f of foodItems) {
      if (f.name.toLowerCase().includes(q)) {
        results.push({ label: f.name, sub: `Dish · ₹${f.basePrice}`, to: `/recipes?foodId=${f.id}` });
      }
    }
    for (const r of recipes) {
      if (r.name.toLowerCase().includes(q)) {
        results.push({ label: r.name, sub: `Recipe · v${r.version}`, to: `/recipes?foodId=${r.foodItemId}` });
      }
    }
    for (const i of inventory) {
      if (i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)) {
        results.push({ label: i.name, sub: `Inventory · ${i.currentQuantity} ${i.unit}`, to: '/inventory' });
      }
    }
    for (const g of NAV_GROUPS) {
      for (const item of g.items) {
        if (item.label.toLowerCase().includes(q)) {
          results.push({ label: item.label, sub: 'Page', to: item.to });
        }
      }
    }
    return results.slice(0, 8);
  }, [searchQuery, companies, foodItems, recipes, inventory]);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy text-slate-200 dark:bg-navy-950">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
        <SmartMediaImage
          src="/images/rekha-logo.svg"
          alt="Rekha Caters Logo"
          category="COMPANY"
          fit="contain"
          className="h-10 w-10 shrink-0 rounded-xl bg-white p-0.5 shadow-md"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold tracking-tight text-white">{settings.brandName}</p>
          <p className="truncate text-[10px] text-sky-200/80">{settings.tagline}</p>
        </div>
      </div>

      <nav className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-sky-200/50">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all',
                        isActive
                          ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/10'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-white/5 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-sky-200">Platform</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              29 Modules
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-300/80">Modular Monolith · DAG Safe · Live</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside className="hidden w-64 shrink-0 print:hidden lg:sticky lg:top-0 lg:block lg:h-screen">{sidebarContent}</aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-white/80 hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md print:hidden dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Working Live Global Quick Search */}
            <div className="relative hidden w-72 sm:block md:w-96">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search companies, dishes, recipes, inventory..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-navy-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
              {searchOpen && searchQuery.trim() && (
                <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-elevated dark:border-slate-700 dark:bg-slate-900">
                  {searchResults.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500">No matches found for &ldquo;{searchQuery}&rdquo;</p>
                  ) : (
                    searchResults.map((res, i) => (
                      <button
                        key={i}
                        onMouseDown={() => {
                          navigate(res.to);
                          setSearchQuery('');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between border-b border-slate-100 px-3.5 py-2 text-left text-xs last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                      >
                        <span className="font-semibold text-slate-900 dark:text-white">{res.label}</span>
                        <span className="text-[10px] text-slate-500">{res.sub}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge variant="success" className="hidden sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Auto-Saved Studio
            </Badge>
            <button
              onClick={toggleDarkMode}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-orange px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-elevated dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-800">
                    <span className="text-xs font-bold">Notifications ({unreadCount} unread)</span>
                    <button onClick={() => markAllNotificationsRead()} className="text-[11px] font-medium text-navy hover:underline dark:text-sky-300">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {notifications.slice(0, 8).map((n) => (
                      <div key={n.id} className={`p-3 text-xs ${n.read ? 'opacity-60' : 'bg-sky-50/40 dark:bg-slate-800/40'}`}>
                        <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{n.message}</p>
                        <p className="mt-1 text-[10px] text-slate-400">{n.createdAt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative ml-1 border-l border-slate-200 pl-3 dark:border-slate-700">
              <button
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-lg p-1 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                  {initials}
                </div>
                <div className="hidden md:block">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{user?.name ?? 'Rekha Sundaram'}</p>
                  <p className="text-[11px] text-slate-500">{user?.roles?.[0] ?? 'OWNER'} · {settings.brandName}</p>
                </div>
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-elevated dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-800">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{user?.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-emerald-600">{user?.tenantName ?? settings.brandName}</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
