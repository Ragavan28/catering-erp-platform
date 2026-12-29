import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, Power, Boxes } from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, PageHeader } from '@/components/ui/primitives';

export function ModuleRegistryPage() {
  const { modules, toggleModule } = useErp();
  const [tierFilter, setTierFilter] = useState('ALL');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; dependents?: string[] } | null>(null);

  const tiers = ['ALL', 'FOUNDATION', 'PLATFORM', 'CULINARY', 'OPERATIONS', 'FINANCE', 'INTELLIGENCE'];
  const visible = modules.filter((m) => tierFilter === 'ALL' || m.tier === tierFilter);

  const handleToggle = (moduleId: string, enable: boolean) => {
    const res = toggleModule(moduleId, enable);
    setFeedback({ ok: res.ok, text: res.message, dependents: res.dependents });
  };

  return (
    <div>
      <PageHeader
        title="Dynamic Module Registry"
        description={`${modules.length} pluggable ERP modules governed by an acyclic dependency DAG. Disabling a module preserves all data and warns on active dependents.`}
        actions={
          <Badge variant="success">
            <Boxes className="h-3.5 w-3.5" /> {modules.filter((m) => m.status === 'ACTIVE').length} / {modules.length} Active
          </Badge>
        }
      />

      {feedback && (
        <div
          className={`mb-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            feedback.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-orange-300 bg-orange-50 text-orange-900'
          }`}
        >
          {feedback.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <div>
            <p className="font-medium">{feedback.text}</p>
            {feedback.dependents && feedback.dependents.length > 0 && (
              <p className="mt-1 text-xs">Dependent modules: {feedback.dependents.join(', ')}</p>
            )}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-1.5">
        {tiers.map((t) => (
          <Button key={t} size="sm" variant={tierFilter === t ? 'default' : 'outline'} onClick={() => setTierFilter(t)}>
            {t}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((mod) => (
          <Card key={mod.moduleId} className={mod.status === 'DISABLED' ? 'opacity-70' : ''}>
            <CardContent className="flex h-full flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{mod.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">{mod.moduleId} · v{mod.version}</p>
                  </div>
                  <Badge variant={mod.status === 'ACTIVE' ? 'success' : 'neutral'}>{mod.status}</Badge>
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{mod.description}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  <Badge variant="default">{mod.tier}</Badge>
                  {mod.isCore && (
                    <Badge variant="warning"><Lock className="h-3 w-3" /> Core</Badge>
                  )}
                  {mod.dependencies.length > 0 && (
                    <Badge variant="neutral">Deps: {mod.dependencies.length}</Badge>
                  )}
                </div>
                {mod.dependencies.length > 0 && (
                  <p className="mt-2 text-[10px] text-slate-500">Requires: {mod.dependencies.join(', ')}</p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-[10px] font-medium text-emerald-600">Health: {mod.status === 'ACTIVE' ? 'HEALTHY' : 'READ-ONLY'}</span>
                <Button
                  size="sm"
                  variant={mod.status === 'ACTIVE' ? 'outline' : 'success'}
                  onClick={() => handleToggle(mod.moduleId, mod.status !== 'ACTIVE')}
                >
                  <Power className="h-3.5 w-3.5" /> {mod.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
