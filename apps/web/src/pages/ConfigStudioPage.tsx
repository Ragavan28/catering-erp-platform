import { useState } from 'react';
import type { DynamicFieldType } from '@catering-erp/contracts';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';

const FIELD_TYPES: DynamicFieldType[] = [
  'TEXT', 'NUMBER', 'DECIMAL', 'CURRENCY', 'DATE', 'DATETIME',
  'DROPDOWN', 'MULTI_SELECT', 'CHECKBOX', 'RADIO', 'FILE_UPLOAD',
  'BOOLEAN', 'FORMULA', 'REFERENCE',
];

export function ConfigStudioPage() {
  const {
    formFields, addFormField, removeFormField, moveFormField,
    rules, addRule,
    configVersions, rollbackConfig,
    uiLayout, updateWidgets, restoreDefaultLayout,
  } = useErp();

  const [tab, setTab] = useState<'FORMS' | 'RULES' | 'UI_LAYOUT' | 'VERSIONS'>('FORMS');
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<DynamicFieldType>('TEXT');
  const [newReq, setNewReq] = useState(false);

  const [ruleName, setRuleName] = useState('');
  const [ruleField, setRuleField] = useState('totalAmount');
  const [ruleOp, setRuleOp] = useState<'GT' | 'LT' | 'EQ'>('GT');
  const [ruleVal, setRuleVal] = useState('100000');

  const handleAddField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const key = newLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || `field_${Date.now()}`;
    addFormField({
      id: `cf-${Date.now()}`,
      key: key.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase()),
      label: newLabel,
      type: newType,
      sectionId: 'default',
      order: formFields.length,
      options: newType === 'DROPDOWN' || newType === 'RADIO' ? [{ label: 'Option A', value: 'A' }, { label: 'Option B', value: 'B' }] : undefined,
      validation: { required: newReq },
      editableRoles: ['OWNER', 'ADMIN'],
      visibleRoles: [],
      reportable: true,
      width: 'HALF',
    });
    setNewLabel('');
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) return;
    addRule({
      code: ruleName.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 28),
      name: ruleName,
      moduleId: 'system-configuration',
      triggerEvent: 'InvoiceGenerated.v1',
      roles: [],
      priority: 50,
      version: 1,
      status: 'PUBLISHED',
      condition: { type: 'CONDITION', field: ruleField, operator: ruleOp, value: Number(ruleVal) },
      actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OWNER' } }],
    });
    setRuleName('');
  };

  const toggleWidget = (id: string) => {
    updateWidgets(uiLayout.dashboardWidgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)));
  };

  const moveWidget = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= uiLayout.dashboardWidgets.length) return;
    const copy = [...uiLayout.dashboardWidgets];
    const [item] = copy.splice(idx, 1);
    copy.splice(next, 0, item);
    updateWidgets(copy.map((w, i) => ({ ...w, order: i })));
  };

  return (
    <div>
      <PageHeader
        title="Configuration & UI Studio"
        description="Modify dynamic forms (14 field types), safe AST business rules, dashboard widget layouts, and versioned configs without code changes."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {(['FORMS', 'RULES', 'UI_LAYOUT', 'VERSIONS'] as const).map((t) => (
              <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} onClick={() => setTab(t)}>
                {t.replace('_', ' ')}
              </Button>
            ))}
          </div>
        }
      />

      {tab === 'FORMS' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Dynamic Form Builder — Company Onboarding Extended</CardTitle>
              <p className="text-xs text-slate-500">Hybrid Storage: Core relational columns remain strongly typed; custom attributes store safely in validated JSONB.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddField} className="grid grid-cols-1 gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50 sm:grid-cols-4">
                <Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Field label..." className="sm:col-span-2" />
                <Select value={newType} onChange={(e) => setNewType(e.target.value as DynamicFieldType)}>
                  {FIELD_TYPES.map((ft) => <option key={ft} value={ft}>{ft}</option>)}
                </Select>
                <Button type="submit" size="sm" variant="success"><Plus className="h-3.5 w-3.5" /> Add</Button>
                <label className="flex items-center gap-2 text-xs text-slate-600 sm:col-span-4">
                  <input type="checkbox" checked={newReq} onChange={(e) => setNewReq(e.target.checked)} /> Required field
                </label>
              </form>

              <div className="space-y-2">
                {formFields.map((f, idx) => (
                  <div key={f.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-700">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {f.label} {f.validation.required && <span className="text-red-500">*</span>}
                      </p>
                      <p className="text-[11px] text-slate-500">key: {f.key} · type: {f.type} · editable: {f.editableRoles.join(', ')}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" onClick={() => moveFormField(f.id, 'up')} disabled={idx === 0}><ArrowUp className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => moveFormField(f.id, 'down')} disabled={idx === formFields.length - 1}><ArrowDown className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => removeFormField(f.id)}><Trash2 className="h-3.5 w-3.5 text-red-500" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Live Form Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {formFields.map((f) => (
                <div key={f.id}>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {f.label} {f.validation.required && <span className="text-red-500">*</span>}
                  </label>
                  {f.type === 'DROPDOWN' || f.type === 'RADIO' ? (
                    <Select>
                      {f.options?.map((o) => <option key={o.value}>{o.label}</option>)}
                    </Select>
                  ) : f.type === 'BOOLEAN' || f.type === 'CHECKBOX' ? (
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" /> Toggle value</label>
                  ) : (
                    <Input placeholder={`Enter ${f.label} (${f.type})`} type={f.type === 'NUMBER' || f.type === 'CURRENCY' ? 'number' : f.type === 'DATE' ? 'date' : 'text'} />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'RULES' && (
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-green" /> Create Safe AST Business Rule (Zero eval / Zero SQL)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddRule} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                <Input value={ruleName} onChange={(e) => setRuleName(e.target.value)} placeholder="Rule name (e.g. PO Over 1L)" className="sm:col-span-2" required />
                <Input value={ruleField} onChange={(e) => setRuleField(e.target.value)} placeholder="Field (totalAmount)" />
                <div className="flex gap-1.5">
                  <Select value={ruleOp} onChange={(e) => setRuleOp(e.target.value as 'GT' | 'LT' | 'EQ')} className="w-24">
                    <option value="GT">&gt;</option>
                    <option value="LT">&lt;</option>
                    <option value="EQ">=</option>
                  </Select>
                  <Input value={ruleVal} onChange={(e) => setRuleVal(e.target.value)} placeholder="Threshold" />
                </div>
                <Button type="submit" variant="success">Publish Rule</Button>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {rules.map((r) => (
              <Card key={r.code}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{r.name}</p>
                      <p className="mt-0.5 text-[11px] font-mono text-slate-500">{r.code} · {r.triggerEvent}</p>
                    </div>
                    <Badge variant="success">v{r.version} {r.status}</Badge>
                  </div>
                  <div className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    IF {JSON.stringify(r.condition)} THEN {r.actions.map((a) => a.type).join(', ')}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'UI_LAYOUT' && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Dynamic Dashboard Widget Studio (Layout v{uiLayout.version})</CardTitle>
              <p className="text-xs text-slate-500">Toggle widget visibility and reorder dashboard sections live — changes reflect immediately on the Dashboard.</p>
            </div>
            <Button size="sm" variant="outline" onClick={restoreDefaultLayout}>
              <RotateCcw className="h-3.5 w-3.5" /> Restore Default
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {[...uiLayout.dashboardWidgets].sort((a, b) => a.order - b.order).map((w, idx) => (
              <div key={w.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <Badge variant={w.visible ? 'success' : 'neutral'}>{w.visible ? 'Visible' : 'Hidden'}</Badge>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{w.title}</p>
                    <p className="text-[11px] text-slate-500">{w.type} · Span {w.colSpan}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="ghost" onClick={() => moveWidget(idx, -1)} disabled={idx === 0}><ArrowUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => moveWidget(idx, 1)} disabled={idx === uiLayout.dashboardWidgets.length - 1}><ArrowDown className="h-4 w-4" /></Button>
                  <Button size="sm" variant="outline" onClick={() => toggleWidget(w.id)}>
                    {w.visible ? <><EyeOff className="h-3.5 w-3.5" /> Hide</> : <><Eye className="h-3.5 w-3.5" /> Show</>}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'VERSIONS' && (
        <Card>
          <CardHeader>
            <CardTitle>Configuration Version History & Safe Rollback</CardTitle>
            <p className="text-xs text-slate-500">Rolling back creates a new immutable published version; historical invoices retain their original snapshot.</p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[...configVersions].reverse().map((v) => (
              <div key={`${v.configKey}-${v.version}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {v.configKey} <span className="font-mono text-xs text-slate-500">v{v.version}</span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{v.summary}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">{JSON.stringify(v.payload)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={v.status === 'PUBLISHED' ? 'success' : 'neutral'}>{v.status}</Badge>
                  {v.status !== 'PUBLISHED' && (
                    <Button size="sm" variant="outline" onClick={() => rollbackConfig(v.configKey, v.version)}>
                      <RotateCcw className="h-3.5 w-3.5" /> Rollback Here
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
