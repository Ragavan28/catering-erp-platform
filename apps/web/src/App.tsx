import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from '@/data/auth-context';
import { ErpProvider } from '@/data/erp-context';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CompaniesPage } from '@/pages/CompaniesPage';
import { MessContractsPage } from '@/pages/MessContractsPage';
import { MenusPage } from '@/pages/MenusPage';
import { WorkflowDesignerPage } from '@/pages/WorkflowDesignerPage';
import { ConfigStudioPage } from '@/pages/ConfigStudioPage';
import { ModuleRegistryPage } from '@/pages/ModuleRegistryPage';
import { AIAssistantPage } from '@/pages/AIAssistantPage';
import { RecipesPage } from '@/pages/RecipesPage';
import { CrmPage } from '@/pages/CrmPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { AttendancePage } from '@/pages/AttendancePage';
import { PayrollPage } from '@/pages/PayrollPage';
import { EventBookingsPage } from '@/pages/EventBookingsPage';
import { EquipmentPage } from '@/pages/EquipmentPage';
import {
  EmployeesPage,
  ExpensesPage,
  InventoryPage,
  KitchenPage,
  MealPlanningPage,
  PurchasePage,
} from '@/pages/OperationsPages';
import {
  AuditLogsPage,
  BillingPage,
  PaymentsPage,
  ReportsPage,
  SettingsPage,
} from '@/pages/FinanceAndPlatformPages';

const queryClient = new QueryClient();

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex items-center gap-2.5 text-sm font-medium text-navy dark:text-sky-200">
          <Loader2 className="h-5 w-5 animate-spin" /> Verifying secure session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ErpProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <RequireAuth>
                    <AppShell />
                  </RequireAuth>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/crm" element={<CrmPage />} />
                <Route path="/event-bookings" element={<EventBookingsPage />} />
                <Route path="/companies" element={<CompaniesPage />} />
                <Route path="/messes" element={<MessContractsPage />} />
                <Route path="/messes/:messId" element={<MessContractsPage />} />
                <Route path="/menus" element={<MenusPage />} />
                <Route path="/meal-planning" element={<MealPlanningPage />} />
                <Route path="/recipes" element={<RecipesPage />} />
                <Route path="/kitchen" element={<KitchenPage />} />
                <Route path="/inventory" element={<InventoryPage />} />
                <Route path="/equipment" element={<EquipmentPage />} />
                <Route path="/purchase" element={<PurchasePage />} />
                <Route path="/onboarding" element={<OnboardingPage />} />
                <Route path="/employees" element={<EmployeesPage />} />
                <Route path="/attendance" element={<AttendancePage />} />
                <Route path="/payroll" element={<PayrollPage />} />
                <Route path="/expenses" element={<ExpensesPage />} />
                <Route path="/billing" element={<BillingPage />} />
                <Route path="/payments" element={<PaymentsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/ai-assistant" element={<AIAssistantPage />} />
                <Route path="/workflows" element={<WorkflowDesignerPage />} />
                <Route path="/config-studio" element={<ConfigStudioPage />} />
                <Route path="/module-registry" element={<ModuleRegistryPage />} />
                <Route path="/audit-logs" element={<AuditLogsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ErpProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
export default App;
