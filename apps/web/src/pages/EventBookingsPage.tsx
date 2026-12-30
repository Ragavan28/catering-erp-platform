import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { AgencyCategory, EventBookingStatus, EventType, SubEventShift } from '@catering-erp/contracts';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  CalendarDays,
  Plus,
  PartyPopper,
  ShoppingCart,
  Printer,
  Share2,
  Users,
  TrendingUp,
  Languages,
  CheckCircle2,
  MapPin,
  Phone,
  FileText,
  Boxes,
  Clock,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import type { ClientCrmLead } from '@/data/crm-hr-types';
import { BILINGUAL_LABELS, type SheetLang } from '@/data/bilingual';
import {
  buildQuotationWhatsAppUrl,
  buildRawMaterialWhatsAppUrl,
  computeEventPnL,
  computeEventRawMaterials,
} from '@/data/events-catering-calc';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';
import { formatINR } from '@/lib/utils';

const EVENT_TYPES: EventType[] = [
  'WEDDING',
  'RECEPTION',
  'ENGAGEMENT',
  'HOUSEWARMING',
  'CORPORATE_EVENT',
  'BIRTHDAY_PARTY',
  'RELIGIOUS_FUNCTION',
  'OTHER',
];

const STATUS_BADGE: Record<EventBookingStatus, 'default' | 'success' | 'warning' | 'danger' | 'neutral' | 'purple'> = {
  ENQUIRY: 'neutral',
  QUOTED: 'purple',
  CONFIRMED: 'success',
  IN_PROGRESS: 'warning',
  COMPLETED: 'default',
  CANCELLED: 'danger',
};

export function EventBookingsPage() {
  const {
    eventBookings,
    foodItems,
    recipes,
    inventory,
    agencies,
    agencyAllocations,
    equipmentDispatches,
    businessProfile,
    addEventBooking,
    addSubEvent,
    deleteEventSubEvent,
    toggleSubEventDish,
    updateEventStatus,
    createEventShortagePR,
    generateEventInvoice,
    addAgency,
    assignAgencyToEvent,
  } = useErp();

  const location = useLocation();
  const [fromLeadId, setFromLeadId] = useState<string | undefined>(undefined);

  const [viewMode, setViewMode] = useState<'BOOKINGS' | 'CALENDAR' | 'AGENCIES'>('BOOKINGS');
  const [selectedId, setSelectedId] = useState<string>(eventBookings[0]?.id ?? '');
  const [detailTab, setDetailTab] = useState<'SUB_EVENTS' | 'RAW_MATERIALS' | 'AGENCIES' | 'PNL' | 'QUOTATION'>('SUB_EVENTS');
  const [lang, setLang] = useState<SheetLang>('EN');
  const [calMonth, setCalMonth] = useState('2027-01');
  const [showNewBooking, setShowNewBooking] = useState(false);
  const [showAddSub, setShowAddSub] = useState(false);
  const [showAssignAgency, setShowAssignAgency] = useState(false);
  const [showNewAgency, setShowNewAgency] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // New Booking Form
  const [bTitle, setBTitle] = useState('');
  const [bType, setBType] = useState<EventType>('WEDDING');
  const [bClient, setBClient] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bVenue, setBVenue] = useState('');
  const [bCity, setBCity] = useState('Chennai');
  const [bStart, setBStart] = useState('2027-01-25');
  const [bEnd, setBEnd] = useState('2027-01-25');
  const [bAdvance, setBAdvance] = useState('50000');
  const [bVeg, setBVeg] = useState('350');
  const [bNonVeg, setBNonVeg] = useState('0');
  const [bRate, setBRate] = useState('320');

  useEffect(() => {
    const state = location.state as { fromLead?: ClientCrmLead } | null;
    const lead = state?.fromLead;
    if (!lead) return;
    setFromLeadId(lead.id);
    setBTitle(`${lead.companyName} Catering Event`);
    setBType('CORPORATE_EVENT');
    setBClient(lead.contactName || lead.companyName);
    setBPhone(lead.contactPhone || '');
    setBCity(lead.city || 'Chennai');
    setBVeg(String(lead.expectedDailyMeals || 200));
    setShowNewBooking(true);
    setViewMode('BOOKINGS');
  }, [location.state]);

  // Add Sub-Event Form
  const [sTitle, setSTitle] = useState('');
  const [sDate, setSDate] = useState('2027-01-15');
  const [sShift, setSShift] = useState<SubEventShift>('AFTERNOON');
  const [sTime, setSTime] = useState('12:30');
  const [sHall, setSHall] = useState('Main Hall');
  const [sVeg, setSVeg] = useState('250');
  const [sNonVeg, setSNonVeg] = useState('0');
  const [sRate, setSRate] = useState('300');
  const [sStyle, setSStyle] = useState<'BANANA_LEAF' | 'BUFFET' | 'PLATED' | 'BOX_PACKED' | 'LIVE_COUNTER'>('BANANA_LEAF');

  // Assign Agency Form
  const [aAgencyId, setAAgencyId] = useState(agencies[0]?.id ?? '');
  const [aSubId, setASubId] = useState('');
  const [aQty, setAQty] = useState('15');
  const [aRate, setARate] = useState('750');
  const [aRole, setARole] = useState('Serving captains & buffet crew');

  // New Agency Form
  const [agName, setAgName] = useState('');
  const [agCat, setAgCat] = useState<AgencyCategory>('SERVING_CREW');
  const [agContact, setAgContact] = useState('');
  const [agPhone, setAgPhone] = useState('');
  const [agModel, setAgModel] = useState<'PER_STAFF' | 'PER_PLATE' | 'FIXED_EVENT'>('PER_STAFF');
  const [agRate, setAgRate] = useState('750');

  const selected = eventBookings.find((b) => b.id === selectedId) ?? eventBookings[0] ?? null;

  const rawSheet = useMemo(
    () => (selected ? computeEventRawMaterials(selected, recipes, inventory) : { lines: [], totalFoodCost: 0, shortageCost: 0, shortageCount: 0 }),
    [selected, recipes, inventory],
  );

  const eventPnL = useMemo(
    () => (selected ? computeEventPnL(selected, recipes, inventory, agencyAllocations, equipmentDispatches) : null),
    [selected, recipes, inventory, agencyAllocations, equipmentDispatches],
  );

  const kpis = useMemo(() => {
    const totalRevenue = eventBookings.filter((b) => b.status !== 'CANCELLED').reduce((s, b) => s + b.totalAmount, 0);
    const confirmed = eventBookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS').length;
    const totalGuests = eventBookings.reduce((s, b) => s + b.subEvents.reduce((ss, se) => ss + se.vegGuests + se.nonVegGuests, 0), 0);
    const advances = eventBookings.reduce((s, b) => s + b.advanceReceived, 0);
    return { totalRevenue, confirmed, totalGuests, advances };
  }, [eventBookings]);

  const calendarDays = useMemo(() => {
    const [y, m] = calMonth.split('-').map(Number);
    const days = new Date(y, m, 0).getDate();
    const firstDow = new Date(y, m - 1, 1).getDay();
    return { days, firstDow, prefix: calMonth };
  }, [calMonth]);

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim() || !bClient.trim()) return;
    const created = addEventBooking({
      title: bTitle.trim(),
      eventType: bType,
      clientName: bClient.trim(),
      clientPhone: bPhone.trim() || '+91 98400 00000',
      venueName: bVenue.trim() || 'Main Banquet Hall',
      city: bCity,
      startDate: bStart,
      endDate: bEnd,
      advanceReceived: Number(bAdvance) || 0,
      taxPercent: businessProfile.defaultTaxPercent,
      miscCharges: 10000,
      leadId: fromLeadId,
      notes: fromLeadId ? 'Converted from CRM lead enquiry' : '',
      subEvents: [
        {
          title: 'Main Function Meal',
          eventDate: bStart,
          shift: 'AFTERNOON',
          startTime: '12:30',
          venueHall: bVenue.trim() || 'Main Hall',
          vegGuests: Number(bVeg) || 200,
          nonVegGuests: Number(bNonVeg) || 0,
          ratePerPlate: Number(bRate) || 300,
          servingStyle: bType === 'WEDDING' ? 'BANANA_LEAF' : 'BUFFET',
          foodItemIds: ['fd-vegmeal'],
          specialNotes: '',
        },
      ],
    });
    setSelectedId(created.id);
    setBTitle('');
    setBClient('');
    setBPhone('');
    setShowNewBooking(false);
    setFeedback(`Created booking ${created.bookingNumber} with sub-event! Add more functions or customize menu dishes.`);
  };

  const handleAddSubEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !sTitle.trim()) return;
    addSubEvent(selected.id, {
      title: sTitle.trim(),
      eventDate: sDate,
      shift: sShift,
      startTime: sTime,
      venueHall: sHall,
      vegGuests: Number(sVeg) || 0,
      nonVegGuests: Number(sNonVeg) || 0,
      ratePerPlate: Number(sRate) || 0,
      servingStyle: sStyle,
      foodItemIds: ['fd-idli'],
      specialNotes: '',
    });
    setSTitle('');
    setShowAddSub(false);
    setFeedback(`Added sub-event "${sTitle}" — totals & raw material sheet updated automatically.`);
  };

  const handleAssignAgency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !aAgencyId) return;
    assignAgencyToEvent({
      eventBookingId: selected.id,
      subEventId: aSubId || undefined,
      agencyId: aAgencyId,
      headcountOrPlates: Number(aQty) || 1,
      agreedRate: Number(aRate) || 0,
      roleDescription: aRole,
    });
    setShowAssignAgency(false);
    setFeedback('External agency assigned & added to Expenses + live Event P&L!');
  };

  const handleAddAgency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agName.trim()) return;
    addAgency({
      name: agName.trim(),
      category: agCat,
      contactPerson: agContact || 'Manager',
      phone: agPhone || '+91 98400 00000',
      billingModel: agModel,
      defaultRate: Number(agRate) || 500,
      city: 'Chennai',
    });
    setAgName('');
    setShowNewAgency(false);
    setFeedback(`Registered external agency "${agName}".`);
  };

  const pnlChart = eventPnL
    ? [
        { name: 'Revenue', Amount: eventPnL.revenue, fill: '#0F2547' },
        { name: 'Food Cost', Amount: eventPnL.foodCost, fill: '#EA580C' },
        { name: 'Agencies', Amount: eventPnL.agencyCost, fill: '#7C3AED' },
        { name: 'Vessels', Amount: eventPnL.equipmentCost, fill: '#0284C7' },
        { name: 'Net Profit', Amount: Math.max(0, eventPnL.netProfit), fill: '#16A34A' },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title="Event & Wedding Catering OS (Hybrid Mode)"
        description="Multi-function bookings (Haldi, Muhurtham, Reception, Corporate Gala), auto-combined raw material sheets, external agencies, Tamil/English bilingual PDF & WhatsApp sharing, and live Event P&L."
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button
              size="sm"
              variant={lang === 'TA' ? 'warning' : 'outline'}
              onClick={() => setLang((l) => (l === 'EN' ? 'TA' : 'EN'))}
              title="Switch Print & WhatsApp Language"
            >
              <Languages className="h-4 w-4" /> {lang === 'EN' ? 'EN / தமிழ்' : 'தமிழ் / EN'}
            </Button>
            <Button size="sm" variant={viewMode === 'BOOKINGS' ? 'default' : 'outline'} onClick={() => setViewMode('BOOKINGS')}>
              <PartyPopper className="h-3.5 w-3.5" /> Bookings
            </Button>
            <Button size="sm" variant={viewMode === 'CALENDAR' ? 'default' : 'outline'} onClick={() => setViewMode('CALENDAR')}>
              <CalendarDays className="h-3.5 w-3.5" /> Calendar
            </Button>
            <Button size="sm" variant={viewMode === 'AGENCIES' ? 'default' : 'outline'} onClick={() => setViewMode('AGENCIES')}>
              <Users className="h-3.5 w-3.5" /> Agencies ({agencies.length})
            </Button>
            <Button size="sm" variant="success" onClick={() => setShowNewBooking((s) => !s)}>
              <Plus className="h-4 w-4" /> New Event
            </Button>
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 print:hidden dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="mb-6 grid grid-cols-2 gap-4 print:hidden lg:grid-cols-4">
        <Card className="border-l-4 border-l-navy"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Event Revenue Booked</p><p className="mt-1 text-2xl font-bold">{formatINR(kpis.totalRevenue)}</p></CardContent></Card>
        <Card className="border-l-4 border-l-brand-green"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Confirmed Functions</p><p className="mt-1 text-2xl font-bold">{kpis.confirmed} / {eventBookings.length}</p></CardContent></Card>
        <Card className="border-l-4 border-l-sky-600"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Total Guest Plates</p><p className="mt-1 text-2xl font-bold">{kpis.totalGuests.toLocaleString('en-IN')}</p></CardContent></Card>
        <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Advances Collected</p><p className="mt-1 text-2xl font-bold">{formatINR(kpis.advances)}</p></CardContent></Card>
      </div>

      {/* New Event Form */}
      {showNewBooking && (
        <Card className="mb-6 print:hidden">
          <CardHeader><CardTitle className="text-sm">New Multi-Function Event Booking</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreateBooking} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input value={bTitle} onChange={(e) => setBTitle(e.target.value)} placeholder="Event Title (e.g. Priya & Arun Wedding) *" required />
              <Select value={bType} onChange={(e) => setBType(e.target.value as EventType)}>
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </Select>
              <Input value={bClient} onChange={(e) => setBClient(e.target.value)} placeholder="Client / Family Name *" required />
              <Input value={bPhone} onChange={(e) => setBPhone(e.target.value)} placeholder="WhatsApp / Mobile *" required />
              <Input value={bVenue} onChange={(e) => setBVenue(e.target.value)} placeholder="Mandapam / Venue Name" />
              <Input value={bCity} onChange={(e) => setBCity(e.target.value)} placeholder="City" />
              <Input type="date" value={bStart} onChange={(e) => setBStart(e.target.value)} required />
              <Input type="date" value={bEnd} onChange={(e) => setBEnd(e.target.value)} required />
              <Input type="number" value={bVeg} onChange={(e) => setBVeg(e.target.value)} placeholder="Veg Guests" />
              <Input type="number" value={bNonVeg} onChange={(e) => setBNonVeg(e.target.value)} placeholder="Non-Veg Guests" />
              <Input type="number" value={bRate} onChange={(e) => setBRate(e.target.value)} placeholder="Rate/Plate ₹" />
              <Input type="number" value={bAdvance} onChange={(e) => setBAdvance(e.target.value)} placeholder="Advance ₹" />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" size="sm" variant="success">Save Event Booking</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowNewBooking(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* VIEW 1: BOOKINGS WORKSPACE */}
      {viewMode === 'BOOKINGS' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Booking Sidebar */}
          <div className="space-y-3 print:hidden lg:col-span-4">
            {eventBookings.map((b) => {
              const guests = b.subEvents.reduce((s, se) => s + se.vegGuests + se.nonVegGuests, 0);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selected?.id === b.id
                      ? 'border-navy bg-navy-50/40 shadow-sm dark:border-sky-500 dark:bg-slate-800/80'
                      : 'border-slate-200 bg-white hover:border-navy-300 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{b.title}</p>
                      <p className="text-[11px] text-slate-500">{b.bookingNumber} · {b.eventType.replace('_', ' ')}</p>
                    </div>
                    <Badge variant={STATUS_BADGE[b.status]}>{b.status}</Badge>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {b.startDate}</span>
                    <span>{b.subEvents.length} function(s) · {guests} pax</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs dark:border-slate-800">
                    <span className="font-bold text-navy dark:text-sky-300">{formatINR(b.totalAmount)}</span>
                    <span className="text-emerald-600 font-medium">Adv: {formatINR(b.advanceReceived)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Booking Detail */}
          <div className="lg:col-span-8">
            {selected && (
              <Card>
                <CardHeader className="border-b border-slate-100 print:border-slate-300 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle>{selected.title}</CardTitle>
                        <Badge variant={STATUS_BADGE[selected.status]}>{selected.status}</Badge>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {selected.venueName}, {selected.city}</span>
                        <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {selected.clientName} ({selected.clientPhone})</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 print:hidden">
                      {selected.status !== 'CONFIRMED' && (
                        <Button size="sm" variant="success" onClick={() => updateEventStatus(selected.id, 'CONFIRMED')}>
                          Confirm
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const res = generateEventInvoice(selected.id);
                          if (res.ok) setFeedback(`Invoice ${res.invoiceNumber} generated! Open Billing to collect balance.`);
                        }}
                      >
                        <FileText className="h-3.5 w-3.5" /> {selected.invoiceId ? 'Re-Bill' : 'Generate Invoice'}
                      </Button>
                      <a href={buildQuotationWhatsAppUrl(selected, lang)} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline">
                          <Share2 className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp
                        </Button>
                      </a>
                      <Link to="/equipment">
                        <Button size="sm" variant="outline"><Boxes className="h-3.5 w-3.5" /> Gate Pass</Button>
                      </Link>
                      <Link to="/payments">
                        <Button size="sm" variant="outline"><Wallet className="h-3.5 w-3.5 text-emerald-600" /> Collect Payment</Button>
                      </Link>
                    </div>
                  </div>

                  {/* Detail Tabs */}
                  <div className="mt-4 flex flex-wrap gap-1.5 print:hidden">
                    <Button size="sm" variant={detailTab === 'SUB_EVENTS' ? 'default' : 'outline'} onClick={() => setDetailTab('SUB_EVENTS')}>Sub-Events ({selected.subEvents.length})</Button>
                    <Button size="sm" variant={detailTab === 'RAW_MATERIALS' ? 'default' : 'outline'} onClick={() => setDetailTab('RAW_MATERIALS')}>
                      Raw Material Sheet {rawSheet.shortageCount > 0 ? `(${rawSheet.shortageCount} short)` : ''}
                    </Button>
                    <Button size="sm" variant={detailTab === 'AGENCIES' ? 'default' : 'outline'} onClick={() => setDetailTab('AGENCIES')}>
                      Agencies ({agencyAllocations.filter((a) => a.eventBookingId === selected.id).length})
                    </Button>
                    <Button size="sm" variant={detailTab === 'PNL' ? 'default' : 'outline'} onClick={() => setDetailTab('PNL')}>Live Event P&L</Button>
                    <Button size="sm" variant={detailTab === 'QUOTATION' ? 'default' : 'outline'} onClick={() => setDetailTab('QUOTATION')}>
                      {lang === 'TA' ? 'விலைப்பட்டியல் (PDF)' : 'Quotation PDF'}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-5">
                  {/* SUB-EVENTS */}
                  {detailTab === 'SUB_EVENTS' && (
                    <div className="space-y-4">
                      <div className="flex justify-end">
                        <Button size="sm" variant="success" onClick={() => setShowAddSub((s) => !s)}>
                          <Plus className="h-3.5 w-3.5" /> Add Sub-Event / Function
                        </Button>
                      </div>
                      {showAddSub && (
                        <form onSubmit={handleAddSubEvent} className="grid grid-cols-1 gap-2.5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50 sm:grid-cols-3">
                          <Input value={sTitle} onChange={(e) => setSTitle(e.target.value)} placeholder="Function (e.g. Haldi Lunch)" required />
                          <Input type="date" value={sDate} onChange={(e) => setSDate(e.target.value)} required />
                          <Select value={sShift} onChange={(e) => setSShift(e.target.value as SubEventShift)}>
                            {(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT', 'FULL_DAY'] as SubEventShift[]).map((sh) => <option key={sh}>{sh}</option>)}
                          </Select>
                          <Input type="time" value={sTime} onChange={(e) => setSTime(e.target.value)} />
                          <Input value={sHall} onChange={(e) => setSHall(e.target.value)} placeholder="Hall / Lawn" />
                          <Select value={sStyle} onChange={(e) => setSStyle(e.target.value as typeof sStyle)}>
                            {['BANANA_LEAF', 'BUFFET', 'PLATED', 'BOX_PACKED', 'LIVE_COUNTER'].map((st) => <option key={st}>{st}</option>)}
                          </Select>
                          <Input type="number" value={sVeg} onChange={(e) => setSVeg(e.target.value)} placeholder="Veg Guests" />
                          <Input type="number" value={sNonVeg} onChange={(e) => setSNonVeg(e.target.value)} placeholder="Non-Veg Guests" />
                          <Input type="number" value={sRate} onChange={(e) => setSRate(e.target.value)} placeholder="Rate/Plate ₹" />
                          <div className="flex gap-2 sm:col-span-3">
                            <Button type="submit" size="sm" variant="success">Save Function</Button>
                            <Button type="button" size="sm" variant="outline" onClick={() => setShowAddSub(false)}>Cancel</Button>
                          </div>
                        </form>
                      )}

                      {selected.subEvents.map((se) => {
                        const pax = se.vegGuests + se.nonVegGuests;
                        return (
                          <div key={se.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-slate-900 dark:text-white">{se.title}</p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  <Clock className="mr-1 inline h-3 w-3" /> {se.eventDate} · {se.startTime} ({se.shift}) · {se.venueHall} · {se.servingStyle.replace('_', ' ')}
                                </p>
                              </div>
                              <div className="flex items-start gap-2 text-right text-xs">
                                <div>
                                  <p className="font-bold text-navy dark:text-sky-300">{formatINR(pax * se.ratePerPlate)}</p>
                                  <p className="text-slate-500">{se.vegGuests}V / {se.nonVegGuests}NV × ₹{se.ratePerPlate}</p>
                                </div>
                                {selected.subEvents.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm(`Delete function "${se.title}"?`)) deleteEventSubEvent(selected.id, se.id);
                                    }}
                                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                    title="Delete sub-event"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            {se.specialNotes && <p className="mt-2 rounded-lg bg-amber-50/70 px-3 py-1.5 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">{se.specialNotes}</p>}

                            <p className="mt-3 text-[11px] font-semibold uppercase text-slate-500">Click dishes to toggle in this function menu:</p>
                            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                              {foodItems.map((fi) => {
                                const active = se.foodItemIds.includes(fi.id);
                                return (
                                  <button
                                    key={fi.id}
                                    type="button"
                                    onClick={() => toggleSubEventDish(selected.id, se.id, fi.id)}
                                    className={`flex items-center gap-2 rounded-lg border p-1.5 text-left text-[11px] transition ${
                                      active
                                        ? 'border-brand-green bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                                        : 'border-slate-200 opacity-65 hover:opacity-100 dark:border-slate-700'
                                    }`}
                                  >
                                    <SmartMediaImage src={fi.primaryImageUrl} alt={fi.name} category={fi.category} className="h-8 w-8 shrink-0 rounded" />
                                    <span className="truncate">{fi.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* COMBINED RAW MATERIAL SHEET */}
                  {detailTab === 'RAW_MATERIALS' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-navy dark:text-sky-300">{BILINGUAL_LABELS.kitchenSheetTitle[lang]}</h3>
                          <p className="text-xs text-slate-500">
                            Combined from all {selected.subEvents.length} sub-event menus · Est. Food Cost: <strong>{formatINR(rawSheet.totalFoodCost)}</strong>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2 print:hidden">
                          <Button
                            size="sm"
                            variant="warning"
                            onClick={() => {
                              const res = createEventShortagePR(selected.id);
                              setFeedback(res.message);
                            }}
                          >
                            <ShoppingCart className="h-3.5 w-3.5" /> Draft Shortage PR ({rawSheet.shortageCount})
                          </Button>
                          <a href={buildRawMaterialWhatsAppUrl(selected, rawSheet.lines, lang)} target="_blank" rel="noreferrer">
                            <Button size="sm" variant="outline"><Share2 className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp Sheet</Button>
                          </a>
                          <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print Sheet</Button>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 uppercase text-slate-500">
                            <tr>
                              <th className="py-2">{BILINGUAL_LABELS.itemLabel[lang]}</th>
                              <th>Category</th>
                              <th>{BILINGUAL_LABELS.requiredLabel[lang]}</th>
                              <th>{BILINGUAL_LABELS.inStockLabel[lang]}</th>
                              <th>{BILINGUAL_LABELS.toBuyLabel[lang]}</th>
                              <th className="text-right">Est. Cost</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {rawSheet.lines.map((l) => (
                              <tr key={l.inventoryItemId}>
                                <td className="py-2.5 font-semibold">{l.itemName}</td>
                                <td><Badge variant="neutral">{BILINGUAL_LABELS.categories[l.category]?.[lang] ?? l.category}</Badge></td>
                                <td className="font-bold">{l.requiredQty} {l.unit}</td>
                                <td>{l.availableQty} {l.unit}</td>
                                <td>
                                  {l.shortageQty > 0 ? (
                                    <Badge variant="warning">BUY {l.shortageQty} {l.unit}</Badge>
                                  ) : (
                                    <Badge variant="success">OK</Badge>
                                  )}
                                </td>
                                <td className="text-right font-semibold">{formatINR(l.estimatedCost)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* AGENCIES TAB */}
                  {detailTab === 'AGENCIES' && (
                    <div className="space-y-4">
                      <div className="flex justify-end">
                        <Button size="sm" variant="success" onClick={() => setShowAssignAgency((s) => !s)}>
                          <Plus className="h-3.5 w-3.5" /> Assign External Crew / Agency
                        </Button>
                      </div>
                      {showAssignAgency && (
                        <form onSubmit={handleAssignAgency} className="grid grid-cols-1 gap-2.5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50 sm:grid-cols-2 lg:grid-cols-4">
                          <Select
                            value={aAgencyId}
                            onChange={(e) => {
                              setAAgencyId(e.target.value);
                              const ag = agencies.find((x) => x.id === e.target.value);
                              if (ag) setARate(String(ag.defaultRate));
                            }}
                          >
                            {agencies.map((ag) => <option key={ag.id} value={ag.id}>{ag.name} ({ag.billingModel})</option>)}
                          </Select>
                          <Select value={aSubId} onChange={(e) => setASubId(e.target.value)}>
                            <option value="">Entire Event</option>
                            {selected.subEvents.map((se) => <option key={se.id} value={se.id}>{se.title}</option>)}
                          </Select>
                          <Input type="number" value={aQty} onChange={(e) => setAQty(e.target.value)} placeholder="Qty / Plates" />
                          <Input type="number" value={aRate} onChange={(e) => setARate(e.target.value)} placeholder="Agreed Rate ₹" />
                          <Input value={aRole} onChange={(e) => setARole(e.target.value)} placeholder="Scope / Role" className="sm:col-span-2 lg:col-span-4" />
                          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                            <Button type="submit" size="sm" variant="success">Assign & Log Expense</Button>
                            <Button type="button" size="sm" variant="outline" onClick={() => setShowAssignAgency(false)}>Cancel</Button>
                          </div>
                        </form>
                      )}
                      <div className="space-y-2.5">
                        {agencyAllocations
                          .filter((a) => a.eventBookingId === selected.id)
                          .map((a) => (
                            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-700">
                              <div>
                                <p className="text-sm font-bold">{a.agencyName}</p>
                                <p className="text-slate-500">{a.roleDescription} · {a.headcountOrPlates} × ₹{a.agreedRate}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="success">{a.status}</Badge>
                                <span className="text-sm font-bold">{formatINR(a.totalCost)}</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* LIVE EVENT P&L */}
                  {detailTab === 'PNL' && eventPnL && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl bg-navy-50 p-3 dark:bg-navy-900"><p className="text-[11px] text-slate-500">Event Revenue</p><p className="text-lg font-bold text-navy dark:text-sky-200">{formatINR(eventPnL.revenue)}</p></div>
                        <div className="rounded-xl bg-orange-50 p-3 dark:bg-orange-950/30"><p className="text-[11px] text-slate-500">Total Direct Cost</p><p className="text-lg font-bold text-brand-orange">{formatINR(eventPnL.totalCost)}</p></div>
                        <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/30"><p className="text-[11px] text-slate-500">Net Event Profit</p><p className="text-lg font-bold text-brand-green">{formatINR(eventPnL.netProfit)}</p></div>
                        <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800"><p className="text-[11px] text-slate-500">Margin %</p><p className="flex items-center gap-1 text-lg font-bold"><TrendingUp className="h-4 w-4 text-brand-green" /> {eventPnL.marginPct}%</p></div>
                      </div>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={pnlChart}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Bar dataKey="Amount" radius={[6, 6, 0, 0]}>
                              {pnlChart.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* BILINGUAL PRINTABLE QUOTATION */}
                  {detailTab === 'QUOTATION' && (
                    <div className="space-y-4">
                      <div className="flex justify-end gap-2 print:hidden">
                        <a href={buildQuotationWhatsAppUrl(selected, lang)} target="_blank" rel="noreferrer">
                          <Button size="sm" variant="outline"><Share2 className="h-3.5 w-3.5 text-emerald-600" /> Share WhatsApp</Button>
                        </a>
                        <Button size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print / Save PDF</Button>
                      </div>
                      <div className="rounded-xl border-2 border-slate-200 bg-white p-6 text-slate-900">
                        <div className="flex items-start justify-between border-b-2 border-navy pb-4">
                          <div>
                            <h2 className="text-xl font-bold text-navy">{businessProfile.businessName}</h2>
                            <p className="text-xs text-slate-500">{BILINGUAL_LABELS.quotationTitle[lang]}</p>
                            <p className="mt-0.5 text-[10px] text-slate-500">{businessProfile.address}</p>
                            <p className="text-[10px] text-slate-500">GSTIN: {businessProfile.gstin} · FSSAI: {businessProfile.fssaiNumber} · {businessProfile.phone}</p>
                          </div>
                          <div className="text-right text-xs">
                            <p className="font-mono font-bold">{selected.bookingNumber}</p>
                            <p>{BILINGUAL_LABELS.datesLabel[lang]}: {selected.startDate} → {selected.endDate}</p>
                          </div>
                        </div>
                        <div className="my-4 grid grid-cols-2 gap-3 text-xs">
                          <p><strong>{BILINGUAL_LABELS.clientLabel[lang]}:</strong> {selected.clientName} ({selected.clientPhone})</p>
                          <p><strong>{BILINGUAL_LABELS.venueLabel[lang]}:</strong> {selected.venueName}, {selected.city}</p>
                        </div>
                        <table className="w-full text-left text-xs">
                          <thead className="border-y bg-slate-50 uppercase">
                            <tr><th className="py-2 pl-2">Function</th><th>Date</th><th>{BILINGUAL_LABELS.vegLabel[lang]}/{BILINGUAL_LABELS.nonVegLabel[lang]}</th><th>Rate</th><th className="pr-2 text-right">Amount</th></tr>
                          </thead>
                          <tbody className="divide-y">
                            {selected.subEvents.map((se) => (
                              <tr key={se.id}>
                                <td className="py-2.5 pl-2 font-semibold">{se.title}</td>
                                <td>{se.eventDate} ({se.startTime})</td>
                                <td>{se.vegGuests} / {se.nonVegGuests}</td>
                                <td>₹{se.ratePerPlate}</td>
                                <td className="pr-2 text-right font-bold">{formatINR((se.vegGuests + se.nonVegGuests) * se.ratePerPlate)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <div className="mt-4 ml-auto max-w-xs space-y-1 text-xs">
                          <div className="flex justify-between"><span>{BILINGUAL_LABELS.subtotalLabel[lang]}</span><span>{formatINR(selected.subtotal)}</span></div>
                          <div className="flex justify-between"><span>Misc / Setup</span><span>{formatINR(selected.miscCharges)}</span></div>
                          <div className="flex justify-between"><span>{BILINGUAL_LABELS.taxLabel[lang]} ({selected.taxPercent}%)</span><span>{formatINR(selected.taxAmount)}</span></div>
                          <div className="flex justify-between border-t pt-1.5 text-sm font-bold text-navy"><span>{BILINGUAL_LABELS.grandTotalLabel[lang]}</span><span>{formatINR(selected.totalAmount)}</span></div>
                          <div className="flex justify-between text-emerald-700"><span>{BILINGUAL_LABELS.advanceLabel[lang]}</span><span>{formatINR(selected.advanceReceived)}</span></div>
                          <div className="flex justify-between font-bold text-brand-orange"><span>{BILINGUAL_LABELS.balanceLabel[lang]}</span><span>{formatINR(Math.max(0, selected.totalAmount - selected.advanceReceived))}</span></div>
                        </div>
                        <div className="mt-5 flex flex-wrap justify-between border-t pt-3 text-[10px] text-slate-500">
                          <span>Bank: {businessProfile.bankName} · A/C: {businessProfile.accountNumber} · IFSC: {businessProfile.ifscCode}</span>
                          <span>UPI: {businessProfile.upiId}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: MONTHLY EVENT CALENDAR */}
      {viewMode === 'CALENDAR' && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-navy" /> Event & Function Calendar</CardTitle>
            <Input type="month" value={calMonth} onChange={(e) => setCalMonth(e.target.value)} className="w-40" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold uppercase text-slate-500">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="mt-2 grid grid-cols-7 gap-2">
              {Array.from({ length: calendarDays.firstDow }).map((_, i) => <div key={`empty-${i}`} className="h-24 rounded-lg bg-slate-50/40 dark:bg-slate-900/30" />)}
              {Array.from({ length: calendarDays.days }, (_, i) => i + 1).map((day) => {
                const dateStr = `${calendarDays.prefix}-${String(day).padStart(2, '0')}`;
                const hits = eventBookings.flatMap((b) =>
                  b.subEvents
                    .filter((se) => se.eventDate === dateStr)
                    .map((se) => ({ booking: b, sub: se })),
                );
                return (
                  <div key={day} className="min-h-24 rounded-lg border border-slate-200 bg-white p-1.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                    <span className="font-bold text-slate-700 dark:text-slate-300">{day}</span>
                    <div className="mt-1 space-y-1">
                      {hits.map((h) => (
                        <button
                          key={h.sub.id}
                          onClick={() => {
                            setSelectedId(h.booking.id);
                            setViewMode('BOOKINGS');
                          }}
                          className="block w-full truncate rounded bg-navy px-1.5 py-0.5 text-left text-[10px] font-medium text-white hover:bg-navy-600"
                          title={`${h.booking.title} — ${h.sub.title}`}
                        >
                          {h.sub.vegGuests + h.sub.nonVegGuests}p · {h.sub.title}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* VIEW 3: EXTERNAL AGENCIES DIRECTORY */}
      {viewMode === 'AGENCIES' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" variant="success" onClick={() => setShowNewAgency((s) => !s)}>
              <Plus className="h-4 w-4" /> Add External Agency
            </Button>
          </div>
          {showNewAgency && (
            <Card>
              <CardContent className="p-4">
                <form onSubmit={handleAddAgency} className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Input value={agName} onChange={(e) => setAgName(e.target.value)} placeholder="Agency Name *" required />
                  <Select value={agCat} onChange={(e) => setAgCat(e.target.value as AgencyCategory)}>
                    {(['SERVING_CREW', 'HIRED_CHEFS', 'LIVE_COUNTER', 'CLEANING_UTILITY', 'DECOR_SETUP', 'VALET_TRANSPORT'] as AgencyCategory[]).map((c) => <option key={c}>{c}</option>)}
                  </Select>
                  <Input value={agContact} onChange={(e) => setAgContact(e.target.value)} placeholder="Contact Person" />
                  <Input value={agPhone} onChange={(e) => setAgPhone(e.target.value)} placeholder="Phone" />
                  <Select value={agModel} onChange={(e) => setAgModel(e.target.value as typeof agModel)}>
                    <option value="PER_STAFF">Per Staff</option>
                    <option value="PER_PLATE">Per Plate</option>
                    <option value="FIXED_EVENT">Fixed Event</option>
                  </Select>
                  <Input type="number" value={agRate} onChange={(e) => setAgRate(e.target.value)} placeholder="Rate ₹" />
                  <div className="flex gap-2 sm:col-span-3 lg:col-span-6">
                    <Button type="submit" size="sm" variant="success">Save Agency</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setShowNewAgency(false)}>Cancel</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {agencies.map((ag) => (
              <Card key={ag.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-bold">{ag.name}</p>
                      <p className="text-[11px] text-slate-500">{ag.contactPerson} · {ag.city}</p>
                    </div>
                    <Badge variant="success">★ {ag.rating}</Badge>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <Badge>{ag.category.replace('_', ' ')}</Badge>
                    <span className="font-bold">{formatINR(ag.defaultRate)} ({ag.billingModel.replace('_', ' ')})</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500"><Phone className="mr-1 inline h-3 w-3" /> {ag.phone}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
