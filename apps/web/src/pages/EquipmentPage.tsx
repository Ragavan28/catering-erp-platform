import { useMemo, useState } from 'react';
import type { EquipmentCategory } from '@catering-erp/contracts';
import {
  Plus,
  Truck,
  RotateCcw,
  Printer,
  Share2,
  Languages,
  AlertTriangle,
  CheckCircle2,
  Utensils,
  Trash2,
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { BILINGUAL_LABELS, type SheetLang } from '@/data/bilingual';
import { buildGatePassWhatsAppUrl } from '@/data/events-catering-calc';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

const EQ_CATS: EquipmentCategory[] = [
  'SERVING_VESSELS',
  'CHAFING_DISHES',
  'PLATES_CUTLERY',
  'COOKING_BULK',
  'FURNITURE',
  'DISPLAY_DECOR',
  'TRANSPORT_HOTBOX',
];

export function EquipmentPage() {
  const {
    equipmentItems,
    equipmentDispatches,
    eventBookings,
    businessProfile,
    addEquipmentItem,
    deleteEquipmentItem,
    dispatchEquipment,
    returnEquipmentDispatch,
  } = useErp();

  const [tab, setTab] = useState<'CATALOG' | 'CHALLANS'>('CATALOG');
  const [lang, setLang] = useState<SheetLang>('EN');
  const [showAdd, setShowAdd] = useState(false);
  const [showDispatch, setShowDispatch] = useState(false);
  const [activeReturnId, setActiveReturnId] = useState<string | null>(null);
  const [returnCounts, setReturnCounts] = useState<Record<string, { returned: string; damaged: string; missing: string }>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add Equipment Form
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [tamilName, setTamilName] = useState('');
  const [cat, setCat] = useState<EquipmentCategory>('SERVING_VESSELS');
  const [ownership, setOwnership] = useState<'OWN' | 'RENTED'>('OWN');
  const [totalQty, setTotalQty] = useState('25');
  const [rentalRate, setRentalRate] = useState('100');
  const [replaceCost, setReplaceCost] = useState('800');

  // Dispatch Form
  const [dEventId, setDEventId] = useState(eventBookings[0]?.id ?? '');
  const [dSup, setDSup] = useState('Senthil Nathan');
  const [dVeh, setDVeh] = useState('TN-07-CQ-4821');
  const [dDate, setDDate] = useState('2027-01-13');
  const [dRetDate, setDRetDate] = useState('2027-01-16');
  const [dLines, setDLines] = useState<Array<{ equipmentItemId: string; qty: string }>>([
    { equipmentItemId: equipmentItems[0]?.id ?? '', qty: '10' },
  ]);

  const kpis = useMemo(() => {
    const ownCount = equipmentItems.filter((e) => e.ownership === 'OWN').length;
    const rentedCount = equipmentItems.filter((e) => e.ownership === 'RENTED').length;
    const outOnEvents = equipmentItems.reduce((s, e) => s + (e.totalQuantity - e.availableQuantity), 0);
    const totalBreakage = equipmentDispatches.reduce((s, d) => s + d.breakageCharge, 0);
    return { ownCount, rentedCount, outOnEvents, totalBreakage };
  }, [equipmentItems, equipmentDispatches]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    addEquipmentItem({
      code: code.toUpperCase(),
      name: name.trim(),
      tamilName: tamilName.trim() || undefined,
      category: cat,
      ownership,
      totalQuantity: Number(totalQty) || 1,
      rentalRatePerEvent: Number(rentalRate) || 0,
      replacementCost: Number(replaceCost) || 500,
      unit: 'pcs',
      storageLocation: 'Warehouse Bay',
    });
    setCode('');
    setName('');
    setTamilName('');
    setShowAdd(false);
    setFeedback('Equipment item added to master vessel catalog.');
  };

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = dLines
      .filter((l) => l.equipmentItemId && Number(l.qty) > 0)
      .map((l) => ({ equipmentItemId: l.equipmentItemId, dispatchedQty: Number(l.qty) || 1 }));
    if (!dEventId || validLines.length === 0) return;
    const dsp = dispatchEquipment({
      eventBookingId: dEventId,
      vehicleNumber: dVeh,
      supervisorName: dSup,
      dispatchDate: dDate,
      expectedReturnDate: dRetDate,
      notes: 'Issued for event setup',
      lines: validLines,
    });
    setShowDispatch(false);
    setTab('CHALLANS');
    setFeedback(`Issued Gate Pass Challan ${dsp.challanNumber} with ${validLines.length} item(s). Available stock updated.`);
  };

  const openReturn = (dispatchId: string) => {
    const dsp = equipmentDispatches.find((d) => d.id === dispatchId);
    if (!dsp) return;
    const init: Record<string, { returned: string; damaged: string; missing: string }> = {};
    for (const l of dsp.lines) {
      init[l.equipmentItemId] = {
        returned: String(l.dispatchedQty),
        damaged: '0',
        missing: '0',
      };
    }
    setReturnCounts(init);
    setActiveReturnId(dispatchId);
  };

  const submitReturn = (dispatchId: string) => {
    const dsp = equipmentDispatches.find((d) => d.id === dispatchId);
    if (!dsp) return;
    const lines = dsp.lines.map((l) => {
      const c = returnCounts[l.equipmentItemId] ?? { returned: String(l.dispatchedQty), damaged: '0', missing: '0' };
      return {
        equipmentItemId: l.equipmentItemId,
        returnedQty: Number(c.returned) || 0,
        damagedQty: Number(c.damaged) || 0,
        missingQty: Number(c.missing) || 0,
      };
    });
    returnEquipmentDispatch(dispatchId, new Date().toISOString().slice(0, 10), lines);
    setActiveReturnId(null);
    setFeedback('Return inspection saved! Stock restored & any breakage/missing penalty posted to Expenses.');
  };

  return (
    <div>
      <PageHeader
        title="Crockery, Vessels & Equipment Gate Pass"
        description="Track own & rented utensils, chafing dishes, hot-boxes, and plates. Issue bilingual (English/தமிழ்) Gate Pass challans and auto-charge breakage or missing items after events."
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button size="sm" variant={lang === 'TA' ? 'warning' : 'outline'} onClick={() => setLang((l) => (l === 'EN' ? 'TA' : 'EN'))}>
              <Languages className="h-4 w-4" /> {lang === 'EN' ? 'EN / தமிழ்' : 'தமிழ் / EN'}
            </Button>
            <Button size="sm" variant={tab === 'CATALOG' ? 'default' : 'outline'} onClick={() => setTab('CATALOG')}>Vessel Stock ({equipmentItems.length})</Button>
            <Button size="sm" variant={tab === 'CHALLANS' ? 'default' : 'outline'} onClick={() => setTab('CHALLANS')}>Gate Pass Challans ({equipmentDispatches.length})</Button>
            <Button size="sm" variant="outline" onClick={() => setShowDispatch((s) => !s)}><Truck className="h-4 w-4" /> Dispatch</Button>
            <Button size="sm" variant="success" onClick={() => setShowAdd((s) => !s)}><Plus className="h-4 w-4" /> Add Item</Button>
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 print:hidden">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-4 print:hidden lg:grid-cols-4">
        <Card className="border-l-4 border-l-navy"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Own SKUs</p><p className="mt-1 text-2xl font-bold">{kpis.ownCount}</p></CardContent></Card>
        <Card className="border-l-4 border-l-sky-600"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Rented SKUs</p><p className="mt-1 text-2xl font-bold">{kpis.rentedCount}</p></CardContent></Card>
        <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Units Out on Events</p><p className="mt-1 text-2xl font-bold">{kpis.outOnEvents}</p></CardContent></Card>
        <Card className="border-l-4 border-l-red-500"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Total Breakage Charges</p><p className="mt-1 text-2xl font-bold">{formatINR(kpis.totalBreakage)}</p></CardContent></Card>
      </div>

      {showAdd && (
        <Card className="mb-5 print:hidden">
          <CardContent className="p-4">
            <form onSubmit={handleAddItem} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (EQ-VES-09) *" required />
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Equipment Name (English) *" required />
              <Input value={tamilName} onChange={(e) => setTamilName(e.target.value)} placeholder="தமிழ் பெயர் (Optional)" />
              <Select value={cat} onChange={(e) => setCat(e.target.value as EquipmentCategory)}>
                {EQ_CATS.map((c) => <option key={c}>{c}</option>)}
              </Select>
              <Select value={ownership} onChange={(e) => setOwnership(e.target.value as 'OWN' | 'RENTED')}>
                <option value="OWN">OWN</option>
                <option value="RENTED">RENTED</option>
              </Select>
              <Input type="number" value={totalQty} onChange={(e) => setTotalQty(e.target.value)} placeholder="Total Qty" />
              <Input type="number" value={rentalRate} onChange={(e) => setRentalRate(e.target.value)} placeholder="Rent/Event ₹" />
              <Input type="number" value={replaceCost} onChange={(e) => setReplaceCost(e.target.value)} placeholder="Breakage Cost ₹" />
              <div className="flex gap-2 sm:col-span-4">
                <Button type="submit" size="sm" variant="success">Save Equipment</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showDispatch && (
        <Card className="mb-5 print:hidden">
          <CardHeader><CardTitle className="text-sm">Issue Event Equipment Gate Pass Challan (Multi-Item)</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleDispatch} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Select value={dEventId} onChange={(e) => setDEventId(e.target.value)} className="lg:col-span-2">
                  {eventBookings.map((b) => <option key={b.id} value={b.id}>{b.bookingNumber} — {b.title}</option>)}
                </Select>
                <Input value={dVeh} onChange={(e) => setDVeh(e.target.value)} placeholder="Vehicle #" />
                <Input value={dSup} onChange={(e) => setDSup(e.target.value)} placeholder="Supervisor" />
                <div className="flex gap-2">
                  <Input type="date" value={dDate} onChange={(e) => setDDate(e.target.value)} title="Dispatch Date" />
                  <Input type="date" value={dRetDate} onChange={(e) => setDRetDate(e.target.value)} title="Expected Return" />
                </div>
              </div>
              <div className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] font-semibold uppercase text-slate-500">Vessels / Crockery Lines</p>
                {dLines.map((row, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2">
                    <Select
                      value={row.equipmentItemId}
                      onChange={(e) => setDLines((prev) => prev.map((r, i) => (i === idx ? { ...r, equipmentItemId: e.target.value } : r)))}
                      className="flex-1"
                    >
                      {equipmentItems.map((eq) => (
                        <option key={eq.id} value={eq.id}>{eq.name} (Avail: {eq.availableQuantity})</option>
                      ))}
                    </Select>
                    <Input
                      type="number"
                      min="1"
                      value={row.qty}
                      onChange={(e) => setDLines((prev) => prev.map((r, i) => (i === idx ? { ...r, qty: e.target.value } : r)))}
                      className="w-24"
                      placeholder="Qty"
                    />
                    {dLines.length > 1 && (
                      <Button type="button" size="sm" variant="outline" onClick={() => setDLines((prev) => prev.filter((_, i) => i !== idx))}>
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setDLines((prev) => [...prev, { equipmentItemId: equipmentItems[0]?.id ?? '', qty: '5' }])}
                >
                  <Plus className="h-3.5 w-3.5" /> Add Another Item
                </Button>
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm" variant="success"><Truck className="h-3.5 w-3.5" /> Issue Gate Pass</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowDispatch(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'CATALOG' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {equipmentItems.map((eq) => (
            <Card key={eq.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-navy-50 p-2 text-navy dark:bg-navy-800 dark:text-sky-200"><Utensils className="h-4 w-4" /></div>
                    <div>
                      <p className="text-sm font-bold leading-snug">{lang === 'TA' && eq.tamilName ? eq.tamilName : eq.name}</p>
                      <p className="text-[10px] text-slate-500">{eq.code} · {eq.ownership}</p>
                    </div>
                  </div>
                  <Badge variant={eq.availableQuantity < eq.totalQuantity * 0.25 ? 'warning' : 'success'}>
                    {eq.availableQuantity}/{eq.totalQuantity}
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2 text-center text-[11px] dark:bg-slate-800/50">
                  <div><p className="text-slate-500">Rent/Event</p><p className="font-bold">₹{eq.rentalRatePerEvent}</p></div>
                  <div><p className="text-slate-500">Breakage Cost</p><p className="font-bold text-red-600">₹{eq.replacementCost}</p></div>
                </div>
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => { if (confirm(`Delete equipment "${eq.name}"?`)) deleteEquipmentItem(eq.id); }}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {equipmentDispatches.map((dsp) => {
            const evt = eventBookings.find((b) => b.id === dsp.eventBookingId);
            return (
              <Card key={dsp.id}>
                <CardHeader className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-500">{businessProfile.businessName} · {businessProfile.phone} · GSTIN: {businessProfile.gstin}</p>
                      <CardTitle className="text-base">
                        {BILINGUAL_LABELS.gatePassTitle[lang]} — <span className="font-mono">{dsp.challanNumber}</span>
                      </CardTitle>
                      <p className="mt-1 text-xs text-slate-500">
                        Event: <strong>{evt?.title ?? dsp.eventBookingId}</strong> · {BILINGUAL_LABELS.supervisorLabel[lang]}: {dsp.supervisorName} · {BILINGUAL_LABELS.vehicleLabel[lang]}: {dsp.vehicleNumber ?? '—'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                      <Badge variant={dsp.status === 'RETURNED' ? 'success' : dsp.status === 'PARTIAL_RETURN' ? 'warning' : 'default'}>{dsp.status}</Badge>
                      <a href={buildGatePassWhatsAppUrl(dsp, evt?.title ?? dsp.eventBookingId, lang)} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline"><Share2 className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp</Button>
                      </a>
                      <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print</Button>
                      {dsp.status !== 'RETURNED' && (
                        <Button size="sm" variant="warning" onClick={() => openReturn(dsp.id)}>
                          <RotateCcw className="h-3.5 w-3.5" /> Return Inspection
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b uppercase text-slate-500">
                      <tr>
                        <th className="py-2">{BILINGUAL_LABELS.itemLabel[lang]}</th>
                        <th>{BILINGUAL_LABELS.dispatchedLabel[lang]}</th>
                        <th>{BILINGUAL_LABELS.returnedLabel[lang]}</th>
                        <th>{BILINGUAL_LABELS.damagedLabel[lang]}</th>
                        <th className="text-right">Rent</th>
                        <th className="text-right">Breakage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {dsp.lines.map((l) => {
                        const isReturning = activeReturnId === dsp.id;
                        const rc = returnCounts[l.equipmentItemId] ?? { returned: String(l.dispatchedQty), damaged: '0', missing: '0' };
                        return (
                          <tr key={l.equipmentItemId}>
                            <td className="py-2.5 font-semibold">{lang === 'TA' && l.tamilName ? l.tamilName : l.itemName}</td>
                            <td className="font-bold">{l.dispatchedQty}</td>
                            <td>
                              {isReturning ? (
                                <Input
                                  type="number"
                                  value={rc.returned}
                                  onChange={(e) => setReturnCounts((p) => ({ ...p, [l.equipmentItemId]: { ...rc, returned: e.target.value } }))}
                                  className="h-7 w-16 text-xs"
                                />
                              ) : (
                                l.returnedQty
                              )}
                            </td>
                            <td>
                              {isReturning ? (
                                <div className="flex gap-1">
                                  <Input
                                    type="number"
                                    value={rc.damaged}
                                    onChange={(e) => setReturnCounts((p) => ({ ...p, [l.equipmentItemId]: { ...rc, damaged: e.target.value } }))}
                                    placeholder="Dmg"
                                    className="h-7 w-14 text-xs"
                                  />
                                  <Input
                                    type="number"
                                    value={rc.missing}
                                    onChange={(e) => setReturnCounts((p) => ({ ...p, [l.equipmentItemId]: { ...rc, missing: e.target.value } }))}
                                    placeholder="Miss"
                                    className="h-7 w-14 text-xs"
                                  />
                                </div>
                              ) : (
                                l.damagedQty + l.missingQty
                              )}
                            </td>
                            <td className="text-right">{formatINR(l.rentalCharge)}</td>
                            <td className={`text-right font-semibold ${l.breakageCost > 0 ? 'text-red-600' : ''}`}>
                              {formatINR(l.breakageCost)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">
                      Rental Total: <strong>{formatINR(dsp.rentalTotal)}</strong> · Breakage Penalty: <strong className={dsp.breakageCharge > 0 ? 'text-red-600' : ''}>{formatINR(dsp.breakageCharge)}</strong>
                    </span>
                    {activeReturnId === dsp.id && (
                      <div className="flex gap-2">
                        <Button size="sm" variant="success" onClick={() => submitReturn(dsp.id)}>
                          <AlertTriangle className="h-3.5 w-3.5" /> Confirm Return & Post Breakage
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setActiveReturnId(null)}>Cancel</Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
