import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Plus, Calendar, IndianRupee, CheckCircle2, ClipboardList, Edit2, X } from 'lucide-react';
import { useErp, type ClientCompany } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, Input, PageHeader, Select } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';
import { formatINR } from '@/lib/utils';

export function CompaniesPage() {
  const { companies, messes, formFields, addCompany, updateCompany } = useErp();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<ClientCompany | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [industry, setIndustry] = useState('IT & Software');
  const [city, setCity] = useState('Chennai');
  const [customValues, setCustomValues] = useState<Record<string, unknown>>({});

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    addCompany({
      code: code.toUpperCase(),
      name,
      industry,
      contactName: 'Operations Lead',
      contactEmail: `ops@${code.toLowerCase()}.com`,
      contactPhone: '+91 98400 00000',
      coverImageUrl: '/images/veg-meals.jpg',
      locations: [{ name: `${city} Main Campus`, city, capacity: 400 }],
      contractNumber: `CTR-${code.toUpperCase()}-2026`,
      contractEnd: '2027-12-31',
      contractStatus: 'ACTIVE',
      paymentTermsDays: 30,
      customAttributes: customValues,
    });
    setName('');
    setCode('');
    setCustomValues({});
    setShowAdd(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateCompany(editing.id, {
      name: editing.name,
      industry: editing.industry,
      contactName: editing.contactName,
      contactEmail: editing.contactEmail,
      contactPhone: editing.contactPhone,
      paymentTermsDays: editing.paymentTermsDays,
      contractEnd: editing.contractEnd,
      contractStatus: editing.contractStatus,
    });
    setEditing(null);
  };

  return (
    <div>
      <PageHeader
        title="Client Companies & Contracts"
        description="Multi-company profiles with linked individual mess sites, campus locations, contract SLA thresholds, and dynamic custom fields."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/messes">
              <Button variant="outline"><ClipboardList className="h-4 w-4" /> Manage Messes & Contracts</Button>
            </Link>
            <Button onClick={() => setShowAdd((s) => !s)}>
              <Plus className="h-4 w-4" /> Onboard Company
            </Button>
          </div>
        }
      />

      {showAdd && (
        <Card className="mb-6 border-navy-100">
          <CardContent className="p-5">
            <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
              New Company Onboarding (Includes {formFields.length} Dynamic Form Builder Fields)
            </h3>
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Company Code *</label>
                <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. ACME-IND" required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Company Name *</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Industries Ltd" required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Industry</label>
                <Input value={industry} onChange={(e) => setIndustry(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Primary City</label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} />
              </div>

              {formFields.map((field) => (
                <div key={field.id}>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    {field.label} <span className="text-[10px] text-sky-600">(Custom: {field.type})</span>
                  </label>
                  {field.type === 'DROPDOWN' || field.type === 'RADIO' ? (
                    <Select
                      value={String(customValues[field.key] ?? '')}
                      onChange={(e) => setCustomValues((p) => ({ ...p, [field.key]: e.target.value }))}
                    >
                      <option value="">Select...</option>
                      {field.options?.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </Select>
                  ) : field.type === 'BOOLEAN' ? (
                    <label className="flex h-9 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={Boolean(customValues[field.key])}
                        onChange={(e) => setCustomValues((p) => ({ ...p, [field.key]: e.target.checked }))}
                      />
                      Enabled
                    </label>
                  ) : (
                    <Input
                      type={field.type === 'CURRENCY' || field.type === 'NUMBER' ? 'number' : 'text'}
                      value={String(customValues[field.key] ?? '')}
                      onChange={(e) => setCustomValues((p) => ({ ...p, [field.key]: e.target.value }))}
                    />
                  )}
                </div>
              ))}

              <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" variant="success">Save Company</Button>
                <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {companies.map((c) => {
          const margin = c.monthlyRevenue > 0 ? Math.round(((c.monthlyRevenue - c.monthlyFoodCost) / c.monthlyRevenue) * 100) : 0;
          const companyMesses = messes.filter((m) => m.companyId === c.id);
          return (
            <Card key={c.id} className="overflow-hidden transition hover:shadow-elevated">
              <div className="relative h-40">
                <SmartMediaImage src={c.coverImageUrl} alt={`${c.name} catering profile`} category="COMPANY" className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-900/25 to-transparent" />
                <button
                  type="button"
                  onClick={() => setEditing(c)}
                  className="absolute right-3 top-3 rounded-lg bg-white/90 p-1.5 text-slate-700 shadow-sm hover:bg-white"
                  title="Edit company details"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 font-bold text-navy shadow-sm">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{c.name}</p>
                      <p className="text-[11px] text-sky-100">{c.industry} · {c.code}</p>
                    </div>
                  </div>
                  <Badge variant={c.contractStatus === 'ACTIVE' ? 'success' : 'warning'}>
                    {c.contractStatus === 'ACTIVE' ? 'Active' : 'Expiring'}
                  </Badge>
                </div>
              </div>

              <CardContent className="space-y-4 p-5">
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/50">
                  <div>
                    <p className="text-[10px] uppercase text-slate-500">Revenue</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{formatINR(c.monthlyRevenue)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-500">Mess Sites</p>
                    <p className="text-xs font-bold text-navy dark:text-sky-300">{companyMesses.length}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-500">Gross %</p>
                    <p className="text-xs font-bold text-brand-green">{margin}%</p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {c.locations[0]?.name} ({c.locations[0]?.capacity} seats)
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {c.contractNumber} · Ends {c.contractEnd}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                    Payment Terms: Net {c.paymentTermsDays} days · Contact: {c.contactName}
                  </p>
                </div>

                {companyMesses.length > 0 && (
                  <div className="space-y-1 rounded-lg bg-sky-50/60 p-2.5 text-[11px] dark:bg-slate-800/60">
                    {companyMesses.map((m) => (
                      <Link key={m.id} to={`/messes/${m.id}`} className="flex items-center justify-between hover:underline">
                        <span className="font-medium text-navy dark:text-sky-200">{m.messName}</span>
                        <Badge variant={m.status === 'ACTIVE' ? 'success' : 'warning'}>{m.city}</Badge>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {Object.entries(c.customAttributes).map(([k, v]) => (
                    <Badge key={k} variant="neutral">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" /> {k}: {String(v)}
                    </Badge>
                  ))}
                </div>

                <Link to="/messes" className="block text-right text-xs font-semibold text-navy hover:underline dark:text-sky-300">
                  Manage Messes & Contracts →
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit {editing.code}</h3>
                <button onClick={() => setEditing(null)} className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveEdit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Company Name</label>
                  <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Industry</label>
                  <Input value={editing.industry} onChange={(e) => setEditing({ ...editing, industry: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Contact Person</label>
                  <Input value={editing.contactName} onChange={(e) => setEditing({ ...editing, contactName: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Contact Email</label>
                  <Input type="email" value={editing.contactEmail} onChange={(e) => setEditing({ ...editing, contactEmail: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Contact Phone</label>
                  <Input value={editing.contactPhone} onChange={(e) => setEditing({ ...editing, contactPhone: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Contract End Date</label>
                  <Input type="date" value={editing.contractEnd} onChange={(e) => setEditing({ ...editing, contractEnd: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Payment Terms (Days)</label>
                  <Input type="number" value={editing.paymentTermsDays} onChange={(e) => setEditing({ ...editing, paymentTermsDays: Number(e.target.value) || 30 })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Contract Status</label>
                  <Select value={editing.contractStatus} onChange={(e) => setEditing({ ...editing, contractStatus: e.target.value as 'ACTIVE' | 'EXPIRING_SOON' })}>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="EXPIRING_SOON">EXPIRING_SOON</option>
                  </Select>
                </div>
                <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                  <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                  <Button type="submit" variant="success">Save Changes</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
