import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErpProvider } from '@/data/erp-context';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { CompaniesPage } from '@/pages/CompaniesPage';
import { MenusPage } from '@/pages/MenusPage';
import { WorkflowDesignerPage } from '@/pages/WorkflowDesignerPage';
import { ConfigStudioPage } from '@/pages/ConfigStudioPage';
import { ModuleRegistryPage } from '@/pages/ModuleRegistryPage';
import { AIAssistantPage } from '@/pages/AIAssistantPage';
import { RecipesPage } from '@/pages/RecipesPage';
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

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErpProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/companies" element={<CompaniesPage />} />
              <Route path="/menus" element={<MenusPage />} />
              <Route path="/meal-planning" element={<MealPlanningPage />} />
              <Route path="/recipes" element={<RecipesPage />} />
              <Route path="/kitchen" element={<KitchenPage />} />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/purchase" element={<PurchasePage />} />
              <Route path="/employees" element={<EmployeesPage />} />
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
    </QueryClientProvider>
  );
}
export default App;
