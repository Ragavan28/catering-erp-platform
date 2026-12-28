import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, Power, Boxes, Search, FileCode2, X } from 'lucide-react';
import { useErp, type ClientModule } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, Input, PageHeader } from '@/components/ui/primitives';

export function ModuleRegistryPage() {
  const { modules, toggleModule } = useErp();
  const [tierFilter, setTierFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; dependents?: string[] } | null>(null);
  const [inspectMod, setInspectMod] = useState<ClientModule | null>(null);

  const tiers = ['ALL', 'FOUNDATION', 'PLATFORM', 'CULINARY', 'OPERATIONS', 'FINANCE', 'INTELLIGENCE'];
  const visible = modules.filter((m) => {
    if (tierFilter !== 'ALL' && m.tier !== tierFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.moduleId.toLowerCase().includes(q);
    }
    return true;
  });

  const handleToggle = (moduleId: string, enable: boolean) => {
    const res = toggleModule(moduleId, enable);
    setFeedback({ ok: res.ok, text: res.message, dependents: res.dependents });
  };

  return (
    <div>
      <PageHeader
        title="Dynamic Module Registry"
        description="29 pluggable ERP modules governed by an acyclic dependency DAG. Disabling a module preserves all data and warns on active dependents."
        actions={
          <>
            <div className="relative w-56">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search modules..." className="pl-9" />
            </div>
            <Badge variant="success"><Boxes className="h-3.5 w-3.5" /> {modules.filter((m) => m.status === 'ACTIVE').length} / {modules.length} Active</Badge>
          </>
        }
      />

      {feedback && (
        <div className={`mb-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${feedback.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-orange-300 bg-orange-50 text-orange-900'}`}>
          {feedback.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <div>
            <p className="font-medium">{feedback.text}</p>
            {feedback.dependents && feedback.dependents.length > 0 && <p className="mt-1 text-xs">Dependent modules: {feedback.dependents.join(', ')}</p>}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-1.5">
        {tiers.map((t) => <Button key={t} size="sm" variant={tierFilter === t ? 'default' : 'outline'} onClick={() => setTierFilter(t)}>{t}</Button>)}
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
                  {mod.isCore && <Badge variant="warning"><Lock className="h-3 w-3" /> Core</Badge>}
                  {mod.dependencies.length > 0 && <Badge variant="neutral">Deps: {mod.dependencies.length}</Badge>}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button onClick={() => setInspectMod(mod)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy hover:underline dark:text-sky-300">
                  <FileCode2 className="h-3.5 w-3.5" /> Inspect Contract
                </button>
                <Button size="sm" variant={mod.status === 'ACTIVE' ? 'outline' : 'success'} onClick={() => handleToggle(mod.moduleId, mod.status !== 'ACTIVE')}>
                  <Power className="h-3.5 w-3.5" /> {mod.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {inspectMod && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between bg-navy px-5 py-3.5 text-white">
              <div>
                <h3 className="text-sm font-bold">{inspectMod.name} (v{inspectMod.version})</h3>
                <p className="font-mono text-[11px] text-sky-200">{inspectMod.moduleId}</p>
              </div>
              <button onClick={() => setInspectMod(null)}><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-4 p-5 text-xs">
              <p className="text-slate-600 dark:text-slate-300">{inspectMod.description}</p>
              <div>
                <p className="mb-1.5 font-bold uppercase text-slate-500">Dependencies</p>
                <div className="flex flex-wrap gap-1.5">
                  {inspectMod.dependencies.length ? inspectMod.dependencies.map((d) => <Badge key={d} variant="neutral">{d}</Badge>) : <span className="text-slate-400">None (Foundation Root)</span>}
                </div>
              </div>
              <div>
                <p className="mb-1.5 font-bold uppercase text-slate-500">Emitted Domain Events</p>
                <div className="flex flex-wrap gap-1.5">
                  {inspectMod.emittedEvents.map((e) => <Badge key={e} variant="success">{e}</Badge>)}
                </div>
              </div>
              <div>
                <p className="mb-1.5 font-bold uppercase text-slate-500">Permissions</p>
                <div className="flex flex-wrap gap-1.5">
                  {(inspectMod.permissions ?? []).map((p) => <Badge key={p} variant="default">{p}</Badge>)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
