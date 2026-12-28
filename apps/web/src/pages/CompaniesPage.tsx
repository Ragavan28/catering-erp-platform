import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Plus, Calendar, IndianRupee, CheckCircle2, CalendarDays, Trash2, Search } from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, Input, PageHeader, Select } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';
import { formatINR } from '@/lib/utils';

export function CompaniesPage() {
  const { companies, formFields, addCompany, deleteCompany } = useErp();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [industry, setIndustry] = useState('IT & Software');
  const [city, setCity] = useState('Chennai');
  const [customValues, setCustomValues] = useState<Record<string, unknown>>({});

  const visible = companies.filter((c) => !search.trim() || c.name.toLowerCase().includes(search.toLowerCase()) || c.code.toLowerCase().includes(search.toLowerCase()));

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
      logoUrl: '/images/logo-star.svg',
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

  return (
    <div>
      <PageHeader
        title="Client Companies & Contracts"
        description="Multi-company profiles with bespoke corporate logos, cover photos, weekly menu timetable links, and dynamic custom fields."
        actions={
          <>
            <div className="relative w-56">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company..." className="pl-9" />
            </div>
            <Button variant="success" onClick={() => setShowAdd((s) => !s)}>
              <Plus className="h-4 w-4" /> Onboard Company
            </Button>
          </>
        }
      />

      {showAdd && (
        <Card className="mb-6 border-navy-100">
          <CardContent className="p-5">
            <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
              New Company Onboarding (Auto-creates blank Mon–Sun menu timetable + {formFields.length} dynamic fields)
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
                    {field.label} <span className="text-[10px] text-sky-600">({field.type})</span>
                  </label>
                  {field.type === 'DROPDOWN' || field.type === 'RADIO' ? (
                    <Select value={String(customValues[field.key] ?? '')} onChange={(e) => setCustomValues((p) => ({ ...p, [field.key]: e.target.value }))}>
                      <option value="">Select...</option>
                      {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </Select>
                  ) : field.type === 'BOOLEAN' || field.type === 'CHECKBOX' ? (
                    <label className="flex h-9 items-center gap-2 text-sm">
                      <input type="checkbox" checked={Boolean(customValues[field.key])} onChange={(e) => setCustomValues((p) => ({ ...p, [field.key]: e.target.checked }))} /> Enabled
                    </label>
                  ) : (
                    <Input type={field.type === 'CURRENCY' || field.type === 'NUMBER' ? 'number' : 'text'} value={String(customValues[field.key] ?? '')} onChange={(e) => setCustomValues((p) => ({ ...p, [field.key]: e.target.value }))} />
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visible.map((c) => {
          const margin = c.monthlyRevenue > 0 ? Math.round(((c.monthlyRevenue - c.monthlyFoodCost) / c.monthlyRevenue) * 100) : 0;
          return (
            <Card key={c.id} className="overflow-hidden transition hover:shadow-elevated">
              <div className="relative h-40">
                <SmartMediaImage src={c.coverImageUrl} alt={`${c.name} catering profile`} category="COMPANY" className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-900/35 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <SmartMediaImage
                      src={c.logoUrl}
                      alt={`${c.name} logo`}
                      category="COMPANY"
                      fit="contain"
                      className="h-12 w-12 shrink-0 rounded-xl bg-white p-1 shadow-md"
                    />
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
                    <p className="text-[10px] uppercase text-slate-500">Meals/Day</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{c.dailyMealAvg}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-500">Gross %</p>
                    <p className="text-xs font-bold text-brand-green">{margin}%</p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {c.locations[0]?.name} ({c.locations[0]?.capacity} seats)</p>
                  <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-slate-400" /> {c.contractNumber} · Ends {c.contractEnd}</p>
                  <p className="flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5 text-slate-400" /> Payment Terms: Net {c.paymentTermsDays} days</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(c.customAttributes).map(([k, v]) => (
                    <Badge key={k} variant="neutral">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" /> {k}: {String(v)}
                    </Badge>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link to={`/menus?companyId=${c.id}`} className="flex-1">
                    <Button size="sm" className="w-full">
                      <CalendarDays className="h-3.5 w-3.5" /> Open Weekly Menu Timetable
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (confirm(`Remove company "${c.name}"?`)) deleteCompany(c.id);
                    }}
                    aria-label={`Delete ${c.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
