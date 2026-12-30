import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CrmActivityType, CrmLeadSource, CrmLeadStage } from '@catering-erp/contracts';
import {
  Plus,
  Search,
  Phone,
  Mail,
  Building2,
  Calendar,
  TrendingUp,
  Handshake,
  FileText,
  CheckCircle2,
  ArrowRight,
  X,
  Utensils,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import type { ClientCrmLead } from '@/data/crm-hr-types';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

const STAGES: CrmLeadStage[] = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'TASTING_SCHEDULED',
  'PROPOSAL_SENT',
  'NEGOTIATION',
  'WON',
  'LOST',
];

const STAGE_LABELS: Record<CrmLeadStage, string> = {
  NEW: 'New Lead',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  TASTING_SCHEDULED: 'Tasting Scheduled',
  PROPOSAL_SENT: 'Proposal Sent',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',
};

const STAGE_BADGE: Record<CrmLeadStage, 'default' | 'success' | 'warning' | 'danger' | 'neutral' | 'purple'> = {
  NEW: 'neutral',
  CONTACTED: 'default',
  QUALIFIED: 'default',
  TASTING_SCHEDULED: 'purple',
  PROPOSAL_SENT: 'warning',
  NEGOTIATION: 'warning',
  WON: 'success',
  LOST: 'danger',
};

const BOARD_STAGES: CrmLeadStage[] = [
  'NEW',
  'QUALIFIED',
  'TASTING_SCHEDULED',
  'PROPOSAL_SENT',
  'NEGOTIATION',
  'WON',
];

export function CrmPage() {
  const {
    crmLeads,
    crmActivities,
    crmProposals,
    addCrmLead,
    updateCrmLeadStage,
    addCrmActivity,
    createCrmProposal,
    updateCrmProposalStatus,
    convertLeadToCompany,
  } = useErp();

  const [tab, setTab] = useState<'PIPELINE' | 'TABLE' | 'PROPOSALS'>('PIPELINE');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [showAddLead, setShowAddLead] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add lead form
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('IT & Software');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [city, setCity] = useState('Chennai');
  const [source, setSource] = useState<CrmLeadSource>('WEBSITE');
  const [dailyMeals, setDailyMeals] = useState('350');
  const [tastingDate, setTastingDate] = useState('');
  const [notes, setNotes] = useState('');

  // Drawer sub-forms
  const [actType, setActType] = useState<CrmActivityType>('CALL');
  const [actSummary, setActSummary] = useState('');
  const [actDue, setActDue] = useState('');

  const [showProposalForm, setShowProposalForm] = useState(false);
  const [bfRate, setBfRate] = useState('65');
  const [lnRate, setLnRate] = useState('125');
  const [dnRate, setDnRate] = useState('110');
  const [snRate, setSnRate] = useState('40');
  const [prpValid, setPrpValid] = useState('2027-01-31');
  const [prpNotes, setPrpNotes] = useState('Includes stainless steel buffet counter and dedicated site supervisor.');

  const [showConvertForm, setShowConvertForm] = useState(false);
  const [convertCode, setConvertCode] = useState('');
  const [convertTerms, setConvertTerms] = useState('30');

  const selectedLead = crmLeads.find((l) => l.id === selectedLeadId) ?? null;

  const filteredLeads = useMemo(
    () =>
      crmLeads.filter((l) => {
        if (stageFilter !== 'ALL' && l.stage !== stageFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            l.companyName.toLowerCase().includes(q) ||
            l.contactName.toLowerCase().includes(q) ||
            l.city.toLowerCase().includes(q) ||
            l.leadNumber.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [crmLeads, search, stageFilter],
  );

  const metrics = useMemo(() => {
    const active = crmLeads.filter((l) => l.stage !== 'LOST');
    const pipelineValue = active.reduce((s, l) => s + l.estimatedMonthlyValue, 0);
    const won = crmLeads.filter((l) => l.stage === 'WON').length;
    const tastings = crmLeads.filter((l) => l.stage === 'TASTING_SCHEDULED').length;
    const closed = crmLeads.filter((l) => l.stage === 'WON' || l.stage === 'LOST').length;
    const winRate = closed > 0 ? Math.round((won / closed) * 100) : 0;
    return { total: crmLeads.length, activeCount: active.length, pipelineValue, won, tastings, winRate };
  }, [crmLeads]);

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim() || !contactPhone.trim()) return;
    const created = addCrmLead({
      companyName: companyName.trim(),
      industry,
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      city,
      source,
      expectedDailyMeals: Number(dailyMeals) || 250,
      estimatedMonthlyValue: 0,
      assignedTo: 'Meenakshi Devi',
      tastingDate: tastingDate || undefined,
      nextFollowUpDate: tastingDate || undefined,
      notes,
    });
    setCompanyName('');
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setNotes('');
    setShowAddLead(false);
    setSelectedLeadId(created.id);
    setFeedback(`Created lead ${created.leadNumber} for ${created.companyName}.`);
  };

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !actSummary.trim()) return;
    addCrmActivity(selectedLead.id, actType, actSummary.trim(), actDue || undefined);
    setActSummary('');
    setActDue('');
  };

  const handleCreateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    const prp = createCrmProposal(selectedLead.id, {
      breakfastRate: Number(bfRate) || 0,
      lunchRate: Number(lnRate) || 0,
      dinnerRate: Number(dnRate) || 0,
      snacksRate: Number(snRate) || 0,
      expectedDailyMeals: selectedLead.expectedDailyMeals,
      serviceDaysPerMonth: 26,
      taxPercent: 5,
      validUntil: prpValid,
      notes: prpNotes,
    });
    setShowProposalForm(false);
    setFeedback(`Proposal ${prp.proposalNumber} drafted (${formatINR(prp.monthlyEstimatedValue)}/mo incl. GST).`);
  };

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !convertCode.trim()) return;
    const res = convertLeadToCompany(selectedLead.id, {
      companyCode: convertCode.trim().toUpperCase(),
      paymentTermsDays: Number(convertTerms) || 30,
      breakfastRate: Number(bfRate) || 65,
      lunchRate: Number(lnRate) || 125,
      dinnerRate: Number(dnRate) || 110,
      snacksRate: Number(snRate) || 40,
    });
    if (res.ok) {
      setShowConvertForm(false);
      setFeedback(`"${res.companyName}" converted to Client Company + Contract! Open Companies to view.`);
    }
  };

  const openLeadDrawer = (lead: ClientCrmLead) => {
    setSelectedLeadId(lead.id);
    setConvertCode(lead.companyName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8));
    setShowProposalForm(false);
    setShowConvertForm(false);
  };

  return (
    <div>
      <PageHeader
        title="CRM & Corporate Catering Pipeline"
        description="Manage incoming corporate leads, food tasting schedules, meal-rate proposals, follow-ups, and one-click conversion into active client companies & contracts."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={tab === 'PIPELINE' ? 'default' : 'outline'} onClick={() => setTab('PIPELINE')}>Pipeline Board</Button>
            <Button size="sm" variant={tab === 'TABLE' ? 'default' : 'outline'} onClick={() => setTab('TABLE')}>Leads Table</Button>
            <Button size="sm" variant={tab === 'PROPOSALS' ? 'default' : 'outline'} onClick={() => setTab('PROPOSALS')}>
              Proposals ({crmProposals.length})
            </Button>
            <Button size="sm" variant="success" onClick={() => setShowAddLead((s) => !s)}>
              <Plus className="h-4 w-4" /> New Lead
            </Button>
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-navy">
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Monthly Pipeline Value</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{formatINR(metrics.pipelineValue)}</p>
            <p className="mt-1 text-xs text-slate-500">{metrics.activeCount} active opportunities</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-violet-600">
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Tastings Scheduled</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{metrics.tastings}</p>
            <p className="mt-1 text-xs text-violet-600">Kitchen sampling pipeline</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-brand-green">
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Won Deals</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{metrics.won}</p>
            <p className="mt-1 text-xs text-emerald-600">Ready or converted to Companies</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-brand-orange">
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Proposals Sent</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{crmProposals.length}</p>
            <p className="mt-1 text-xs text-slate-500">Win rate: {metrics.winRate}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Add Lead Form */}
      {showAddLead && (
        <Card className="mb-6 border-navy-100">
          <CardHeader><CardTitle className="text-sm">Capture New Corporate Catering Lead</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreateLead} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Name *" required />
              <Input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Industry" />
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Contact Person *" required />
              <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="Phone *" required />
              <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="Email" />
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
              <Select value={source} onChange={(e) => setSource(e.target.value as CrmLeadSource)}>
                {(['WEBSITE', 'REFERRAL', 'COLD_OUTREACH', 'TRADE_EVENT', 'PARTNER', 'INBOUND_CALL'] as CrmLeadSource[]).map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </Select>
              <Input type="number" value={dailyMeals} onChange={(e) => setDailyMeals(e.target.value)} placeholder="Est. Daily Meals" />
              <Input type="date" value={tastingDate} onChange={(e) => setTastingDate(e.target.value)} title="Tasting / Follow-up Date" />
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Dietary, shifts or SLA notes..." className="sm:col-span-2 lg:col-span-3" />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" size="sm" variant="success">Save Lead</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAddLead(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search Bar */}
      {tab !== 'PROPOSALS' && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company, contact, city, lead #..." className="pl-9" />
          </div>
          {tab === 'TABLE' && (
            <Select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="w-48">
              <option value="ALL">All Stages</option>
              {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
            </Select>
          )}
        </div>
      )}

      {/* Pipeline Kanban Board */}
      {tab === 'PIPELINE' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {BOARD_STAGES.map((stage) => {
            const leadsInStage = filteredLeads.filter((l) =>
              stage === 'NEW' ? l.stage === 'NEW' || l.stage === 'CONTACTED' : l.stage === stage,
            );
            const colTotal = leadsInStage.reduce((s, l) => s + l.estimatedMonthlyValue, 0);
            return (
              <Card key={stage} className="bg-slate-50/70 dark:bg-slate-900/50">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant={STAGE_BADGE[stage]}>{STAGE_LABELS[stage]}</Badge>
                      <span className="text-xs font-semibold text-slate-500">{leadsInStage.length}</span>
                    </div>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{formatINR(colTotal)}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {leadsInStage.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-400 dark:border-slate-700">
                      No leads in this stage
                    </div>
                  ) : (
                    leadsInStage.map((lead) => (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => openLeadDrawer(lead)}
                        className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-navy-600 hover:shadow-md dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{lead.companyName}</p>
                            <p className="text-[11px] text-slate-500">{lead.leadNumber} · {lead.city}</p>
                          </div>
                          {lead.convertedCompanyId && <Badge variant="success">Converted</Badge>}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                            <Utensils className="h-3.5 w-3.5 text-brand-green" /> {lead.expectedDailyMeals}/day
                          </span>
                          <span className="font-bold text-navy dark:text-sky-300">{formatINR(lead.estimatedMonthlyValue)}/mo</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800">
                          <span>{lead.contactName}</span>
                          {lead.nextFollowUpDate && (
                            <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {lead.nextFollowUpDate}</span>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Leads Table */}
      {tab === 'TABLE' && (
        <Card>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5">Lead #</th>
                  <th>Company</th>
                  <th>Contact</th>
                  <th>Daily Meals</th>
                  <th>Est. Monthly</th>
                  <th>Stage</th>
                  <th>Source</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLeads.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 font-mono text-xs">{l.leadNumber}</td>
                    <td>
                      <p className="font-semibold text-slate-900 dark:text-white">{l.companyName}</p>
                      <p className="text-xs text-slate-500">{l.industry} · {l.city}</p>
                    </td>
                    <td>
                      <p className="text-xs font-medium">{l.contactName}</p>
                      <p className="text-[11px] text-slate-500">{l.contactPhone}</p>
                    </td>
                    <td>{l.expectedDailyMeals}</td>
                    <td className="font-bold">{formatINR(l.estimatedMonthlyValue)}</td>
                    <td><Badge variant={STAGE_BADGE[l.stage]}>{STAGE_LABELS[l.stage]}</Badge></td>
                    <td className="text-xs text-slate-500">{l.source.replace('_', ' ')}</td>
                    <td className="text-right">
                      <Button size="sm" variant="outline" onClick={() => openLeadDrawer(l)}>Manage</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Proposals Tab */}
      {tab === 'PROPOSALS' && (
        <div className="space-y-3">
          {crmProposals.map((p) => {
            const lead = crmLeads.find((l) => l.id === p.leadId);
            return (
              <Card key={p.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-navy-50 p-2.5 text-navy dark:bg-navy-800 dark:text-sky-200">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {p.proposalNumber} — {lead?.companyName ?? p.leadId}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        BF ₹{p.breakfastRate} · Lunch ₹{p.lunchRate} · Dinner ₹{p.dinnerRate} · Snacks ₹{p.snacksRate} · {p.expectedDailyMeals} meals/day × {p.serviceDaysPerMonth}d (+{p.taxPercent}% GST)
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">Valid until: {p.validUntil} · {p.notes}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="text-right">
                      <p className="text-[11px] text-slate-500">Est. Monthly</p>
                      <p className="text-base font-bold">{formatINR(p.monthlyEstimatedValue)}</p>
                    </div>
                    <Badge variant={p.status === 'ACCEPTED' ? 'success' : p.status === 'SENT' ? 'warning' : p.status === 'REJECTED' ? 'danger' : 'neutral'}>
                      {p.status}
                    </Badge>
                    {p.status === 'DRAFT' && (
                      <Button size="sm" onClick={() => updateCrmProposalStatus(p.id, 'SENT')}>
                        <Send className="h-3.5 w-3.5" /> Mark Sent
                      </Button>
                    )}
                    {p.status === 'SENT' && (
                      <>
                        <Button size="sm" variant="success" onClick={() => updateCrmProposalStatus(p.id, 'ACCEPTED')}>Accept</Button>
                        <Button size="sm" variant="outline" onClick={() => updateCrmProposalStatus(p.id, 'REJECTED')}>Reject</Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Lead Detail Slide-Over Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-200 p-5 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">{selectedLead.companyName}</h2>
                  <Badge variant={STAGE_BADGE[selectedLead.stage]}>{STAGE_LABELS[selectedLead.stage]}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{selectedLead.leadNumber} · {selectedLead.industry} · {selectedLead.city}</p>
              </div>
              <button onClick={() => setSelectedLeadId(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
              {/* Contact & Value */}
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-800/50">
                <p className="flex items-center gap-1.5 font-semibold"><Building2 className="h-3.5 w-3.5 text-navy" /> {selectedLead.contactName}</p>
                <p className="flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-brand-green" /> {formatINR(selectedLead.estimatedMonthlyValue)}/mo</p>
                <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" /> {selectedLead.contactPhone}</p>
                <p className="flex items-center gap-1.5 truncate"><Mail className="h-3.5 w-3.5 text-slate-400" /> {selectedLead.contactEmail || '—'}</p>
              </div>

              {/* Stage Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">Pipeline Stage</label>
                <div className="flex flex-wrap gap-1.5">
                  {STAGES.map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={selectedLead.stage === st ? 'default' : 'outline'}
                      onClick={() => updateCrmLeadStage(selectedLead.id, st)}
                    >
                      {STAGE_LABELS[st]}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Quick Actions: Proposal & Convert to Company */}
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => { setShowProposalForm((s) => !s); setShowConvertForm(false); }}>
                  <FileText className="h-3.5 w-3.5" /> Create Quotation
                </Button>
                <Link to="/event-bookings" state={{ fromLead: selectedLead }}>
                  <Button type="button" size="sm" variant="outline">
                    <Calendar className="h-3.5 w-3.5 text-violet-600" /> Book Event
                  </Button>
                </Link>
                {selectedLead.convertedCompanyId ? (
                  <Link to="/companies">
                    <Button size="sm" variant="success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Converted — View Company <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                ) : (
                  <Button size="sm" variant="success" onClick={() => { setShowConvertForm((s) => !s); setShowProposalForm(false); }}>
                    <Handshake className="h-3.5 w-3.5" /> Convert to Client Company
                  </Button>
                )}
              </div>

              {showProposalForm && (
                <form onSubmit={handleCreateProposal} className="space-y-3 rounded-xl border border-navy-100 bg-sky-50/40 p-4 dark:border-slate-700 dark:bg-slate-800/40">
                  <p className="text-xs font-bold uppercase text-navy dark:text-sky-300">Meal-Rate Quotation (26 days + 5% GST)</p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div><label className="text-[10px] text-slate-500">Breakfast ₹</label><Input type="number" value={bfRate} onChange={(e) => setBfRate(e.target.value)} /></div>
                    <div><label className="text-[10px] text-slate-500">Lunch ₹</label><Input type="number" value={lnRate} onChange={(e) => setLnRate(e.target.value)} /></div>
                    <div><label className="text-[10px] text-slate-500">Dinner ₹</label><Input type="number" value={dnRate} onChange={(e) => setDnRate(e.target.value)} /></div>
                    <div><label className="text-[10px] text-slate-500">Snacks ₹</label><Input type="number" value={snRate} onChange={(e) => setSnRate(e.target.value)} /></div>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div><label className="text-[10px] text-slate-500">Valid Until</label><Input type="date" value={prpValid} onChange={(e) => setPrpValid(e.target.value)} required /></div>
                    <div><label className="text-[10px] text-slate-500">Proposal Notes</label><Input value={prpNotes} onChange={(e) => setPrpNotes(e.target.value)} /></div>
                  </div>
                  <Button type="submit" size="sm" variant="success">Generate Proposal</Button>
                </form>
              )}

              {showConvertForm && (
                <form onSubmit={handleConvert} className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
                  <p className="text-xs font-bold uppercase text-emerald-800 dark:text-emerald-200">One-Click Convert → Company + Campus Location + Contract</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div><label className="text-[10px] text-slate-600">Company Code *</label><Input value={convertCode} onChange={(e) => setConvertCode(e.target.value)} placeholder="e.g. CREST" required /></div>
                    <div><label className="text-[10px] text-slate-600">Payment Terms (Days)</label><Input type="number" value={convertTerms} onChange={(e) => setConvertTerms(e.target.value)} /></div>
                  </div>
                  <Button type="submit" size="sm" variant="success"><CheckCircle2 className="h-3.5 w-3.5" /> Confirm Conversion</Button>
                </form>
              )}

              {/* Activity Logger */}
              <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <MessageSquarePlus className="h-4 w-4" /> Activity & Follow-up Timeline
                </p>
                <form onSubmit={handleLogActivity} className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Select value={actType} onChange={(e) => setActType(e.target.value as CrmActivityType)}>
                      {(['CALL', 'EMAIL', 'MEETING', 'TASTING', 'NOTE'] as CrmActivityType[]).map((t) => <option key={t}>{t}</option>)}
                    </Select>
                    <Input type="date" value={actDue} onChange={(e) => setActDue(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <Input value={actSummary} onChange={(e) => setActSummary(e.target.value)} placeholder="Log call summary, tasting feedback, follow-up..." />
                    <Button type="submit" size="sm">Log</Button>
                  </div>
                </form>
                <div className="space-y-2">
                  {crmActivities
                    .filter((a) => a.leadId === selectedLead.id)
                    .map((act) => (
                      <div key={act.id} className="rounded-lg border border-slate-100 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                        <div className="flex items-center justify-between">
                          <Badge variant="neutral">{act.type}</Badge>
                          <span className="text-[10px] text-slate-400">{act.createdAt} · {act.createdBy}</span>
                        </div>
                        <p className="mt-1.5 text-slate-700 dark:text-slate-200">{act.summary}</p>
                        {act.dueDate && <p className="mt-1 text-[10px] font-medium text-brand-orange">Due: {act.dueDate}</p>}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
