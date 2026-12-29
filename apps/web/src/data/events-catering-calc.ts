import type { ClientInventoryItem, ClientRecipe } from './erp-context';
import type {
  ClientEquipmentDispatch,
  ClientEventAgencyAllocation,
  ClientEventBooking,
  RawMaterialSheetLine,
} from './events-catering-types';
import type { SheetLang } from './bilingual';
import { formatINR } from '@/lib/utils';

const round2 = (n: number) => Math.round(n * 100) / 100;

export function recalcEventTotals(b: ClientEventBooking): ClientEventBooking {
  const subtotal = round2(
    b.subEvents.reduce((s, se) => s + (se.vegGuests + se.nonVegGuests) * se.ratePerPlate, 0),
  );
  const taxable = subtotal + b.miscCharges;
  const taxAmount = round2(taxable * (b.taxPercent / 100));
  const totalAmount = round2(taxable + taxAmount);
  return { ...b, subtotal, taxAmount, totalAmount };
}

export function computeEventRawMaterials(
  booking: ClientEventBooking,
  recipes: ClientRecipe[],
  inventory: ClientInventoryItem[],
): { lines: RawMaterialSheetLine[]; totalFoodCost: number; shortageCost: number; shortageCount: number } {
  const map = new Map<string, RawMaterialSheetLine>();
  for (const se of booking.subEvents) {
    const guests = se.vegGuests + se.nonVegGuests;
    for (const foodId of se.foodItemIds) {
      const rcp = recipes.find((r) => r.foodItemId === foodId);
      if (!rcp) continue;
      const factor = guests / Math.max(1, rcp.yieldServings);
      for (const ing of rcp.items) {
        const inv = inventory.find((i) => i.id === ing.inventoryItemId);
        const qty = ing.quantityPerYield * factor * (1 + ing.wastageBufferPercent / 100);
        const prev = map.get(ing.inventoryItemId);
        const requiredQty = round2((prev?.requiredQty ?? 0) + qty);
        const availableQty = inv?.currentQuantity ?? 0;
        const unitCost = inv?.unitCost ?? 0;
        map.set(ing.inventoryItemId, {
          inventoryItemId: ing.inventoryItemId,
          itemName: inv?.name ?? ing.inventoryItemId,
          category: inv?.category ?? 'OTHER',
          unit: ing.unit,
          requiredQty,
          availableQty,
          shortageQty: round2(Math.max(0, requiredQty - availableQty)),
          unitCost,
          estimatedCost: round2(requiredQty * unitCost),
        });
      }
    }
  }
  const lines = Array.from(map.values()).sort((a, b) => a.category.localeCompare(b.category));
  const totalFoodCost = round2(lines.reduce((s, l) => s + l.estimatedCost, 0));
  const shortageLines = lines.filter((l) => l.shortageQty > 0);
  const shortageCost = round2(shortageLines.reduce((s, l) => s + l.shortageQty * l.unitCost, 0));
  return { lines, totalFoodCost, shortageCost, shortageCount: shortageLines.length };
}

export function computeEventPnL(
  booking: ClientEventBooking,
  recipes: ClientRecipe[],
  inventory: ClientInventoryItem[],
  allocations: ClientEventAgencyAllocation[],
  dispatches: ClientEquipmentDispatch[],
) {
  const raw = computeEventRawMaterials(booking, recipes, inventory);
  const agencyCost = round2(
    allocations.filter((a) => a.eventBookingId === booking.id).reduce((s, a) => s + a.totalCost, 0),
  );
  const equipmentCost = round2(
    dispatches
      .filter((d) => d.eventBookingId === booking.id)
      .reduce((s, d) => s + d.rentalTotal + d.breakageCharge, 0),
  );
  const overheadEst = round2(booking.miscCharges * 0.6);
  const totalCost = round2(raw.totalFoodCost + agencyCost + equipmentCost + overheadEst);
  const revenue = booking.totalAmount;
  const netProfit = round2(revenue - totalCost);
  const marginPct = revenue > 0 ? round2((netProfit / revenue) * 100) : 0;
  const totalGuests = booking.subEvents.reduce((s, se) => s + se.vegGuests + se.nonVegGuests, 0);
  const balanceDue = round2(Math.max(0, revenue - booking.advanceReceived));
  return { revenue, foodCost: raw.totalFoodCost, agencyCost, equipmentCost, overheadEst, totalCost, netProfit, marginPct, totalGuests, balanceDue };
}

export function buildQuotationWhatsAppUrl(booking: ClientEventBooking, lang: SheetLang): string {
  const totalGuests = booking.subEvents.reduce((s, se) => s + se.vegGuests + se.nonVegGuests, 0);
  const header =
    lang === 'TA'
      ? `*அன்னபூர்ணா கேட்டரிங் — நிகழ்ச்சி விலைப்பட்டியல்*\nநிகழ்ச்சி: ${booking.title}\nவாடிக்கையாளர்: ${booking.clientName}\nமண்டபம்: ${booking.venueName}, ${booking.city}\nதேதி: ${booking.startDate} → ${booking.endDate}\nமொத்த விருந்தினர்கள்: ${totalGuests}\n`
      : `*Annapoorna Catering — Quotation Summary*\nEvent: ${booking.title} (${booking.bookingNumber})\nClient: ${booking.clientName}\nVenue: ${booking.venueName}, ${booking.city}\nDates: ${booking.startDate} to ${booking.endDate}\nTotal Guests: ${totalGuests}\n`;

  const lines = booking.subEvents.map(
    (se, idx) => `${idx + 1}. ${se.title} (${se.eventDate}, ${se.vegGuests}V/${se.nonVegGuests}NV × ₹${se.ratePerPlate})`,
  );
  const footer =
    lang === 'TA'
      ? `\n*மொத்தத் தொகை (GST உட்பட): ${formatINR(booking.totalAmount)}*\nமுன்பணம்: ${formatINR(booking.advanceReceived)}\nமீதி: ${formatINR(Math.max(0, booking.totalAmount - booking.advanceReceived))}`
      : `\n*Grand Total (incl. ${booking.taxPercent}% GST): ${formatINR(booking.totalAmount)}*\nAdvance Paid: ${formatINR(booking.advanceReceived)}\nBalance Due: ${formatINR(Math.max(0, booking.totalAmount - booking.advanceReceived))}`;

  const phoneClean = booking.clientPhone.replace(/[^\d]/g, '');
  const text = encodeURIComponent(`${header}\n${lines.join('\n')}\n${footer}`);
  return phoneClean.length >= 10 ? `https://wa.me/${phoneClean}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildRawMaterialWhatsAppUrl(booking: ClientEventBooking, lines: RawMaterialSheetLine[], lang: SheetLang): string {
  const title =
    lang === 'TA'
      ? `*சமையல் மூலப்பொருள் பட்டியல் — ${booking.title}* (${booking.startDate})`
      : `*Kitchen Raw Material Sheet — ${booking.title}* (${booking.startDate})`;
  const body = lines
    .map((l) => `• ${l.itemName}: ${l.requiredQty} ${l.unit}${l.shortageQty > 0 ? ` (BUY ${l.shortageQty} ${l.unit})` : ' ✓'}`)
    .join('\n');
  return `https://wa.me/?text=${encodeURIComponent(`${title}\n\n${body}`)}`;
}

export function buildGatePassWhatsAppUrl(dispatch: ClientEquipmentDispatch, bookingTitle: string, lang: SheetLang): string {
  const title =
    lang === 'TA'
      ? `*பாத்திரங்கள் கேட் பாஸ் (${dispatch.challanNumber})*\nநிகழ்ச்சி: ${bookingTitle}\nமேற்பார்வையாளர்: ${dispatch.supervisorName}\nவாகனம்: ${dispatch.vehicleNumber ?? '-'}`
      : `*Equipment Gate Pass (${dispatch.challanNumber})*\nEvent: ${bookingTitle}\nSupervisor: ${dispatch.supervisorName}\nVehicle: ${dispatch.vehicleNumber ?? '-'}`;
  const body = dispatch.lines
    .map((l) => `• ${lang === 'TA' && l.tamilName ? l.tamilName : l.itemName}: ${l.dispatchedQty} pcs`)
    .join('\n');
  return `https://wa.me/?text=${encodeURIComponent(`${title}\n\n${body}`)}`;
}
