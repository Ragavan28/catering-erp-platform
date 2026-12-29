import crypto from 'node:crypto';
import type {
  AgencyCategory,
  EquipmentCategory,
  EventBookingStatus,
  EventType,
  SubEventShift,
} from '@catering-erp/contracts';
import type { ErpStateService } from './erp-state.service.js';

export interface SubEventRecord {
  id: string;
  title: string;
  eventDate: string;
  shift: SubEventShift;
  startTime: string;
  venueHall: string;
  vegGuests: number;
  nonVegGuests: number;
  ratePerPlate: number;
  servingStyle: 'BANANA_LEAF' | 'BUFFET' | 'PLATED' | 'BOX_PACKED' | 'LIVE_COUNTER';
  foodItemIds: string[];
  specialNotes: string;
}

export interface EventBookingRecord {
  id: string;
  bookingNumber: string;
  title: string;
  eventType: EventType;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  venueName: string;
  city: string;
  startDate: string;
  endDate: string;
  status: EventBookingStatus;
  subtotal: number;
  miscCharges: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  advanceReceived: number;
  leadId?: string;
  invoiceId?: string;
  notes: string;
  subEvents: SubEventRecord[];
  createdAt: string;
}

export interface EquipmentItemRecord {
  id: string;
  code: string;
  name: string;
  tamilName?: string;
  category: EquipmentCategory;
  ownership: 'OWN' | 'RENTED';
  totalQuantity: number;
  availableQuantity: number;
  rentalRatePerEvent: number;
  replacementCost: number;
  unit: string;
  storageLocation?: string;
}

export interface EquipmentDispatchLineRecord {
  equipmentItemId: string;
  itemName: string;
  tamilName?: string;
  dispatchedQty: number;
  returnedQty: number;
  damagedQty: number;
  missingQty: number;
  rentalCharge: number;
  breakageCost: number;
}

export interface EquipmentDispatchRecord {
  id: string;
  challanNumber: string;
  eventBookingId: string;
  vehicleNumber?: string;
  supervisorName: string;
  dispatchDate: string;
  expectedReturnDate: string;
  returnDate?: string;
  status: 'DISPATCHED' | 'PARTIAL_RETURN' | 'RETURNED';
  rentalTotal: number;
  breakageCharge: number;
  notes: string;
  lines: EquipmentDispatchLineRecord[];
}

export interface CateringAgencyRecord {
  id: string;
  code: string;
  name: string;
  category: AgencyCategory;
  contactPerson: string;
  phone: string;
  billingModel: 'PER_STAFF' | 'PER_PLATE' | 'FIXED_EVENT';
  defaultRate: number;
  rating: number;
  city: string;
}

export interface EventAgencyAllocationRecord {
  id: string;
  eventBookingId: string;
  subEventId?: string;
  agencyId: string;
  agencyName: string;
  headcountOrPlates: number;
  agreedRate: number;
  totalCost: number;
  roleDescription: string;
  status: 'ASSIGNED' | 'CONFIRMED' | 'SETTLED';
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function recalcBookingTotals(b: EventBookingRecord): EventBookingRecord {
  const subtotal = round2(
    b.subEvents.reduce((s, se) => s + (se.vegGuests + se.nonVegGuests) * se.ratePerPlate, 0),
  );
  const taxable = subtotal + b.miscCharges;
  const taxAmount = round2(taxable * (b.taxPercent / 100));
  const totalAmount = round2(taxable + taxAmount);
  return { ...b, subtotal, taxAmount, totalAmount };
}

export class EventsCateringService {
  readonly bookings: EventBookingRecord[] = [
    recalcBookingTotals({
      id: 'evt-1',
      bookingNumber: 'EVT-2027-001',
      title: 'Meenakshi & Karthik Grand Wedding',
      eventType: 'WEDDING',
      clientName: 'Senthil Kumar Family',
      clientPhone: '+91 98400 99881',
      clientEmail: 'senthil.family@gmail.com',
      venueName: 'Sri Varu Venkatachalapathy Palace',
      city: 'Chennai',
      startDate: '2027-01-14',
      endDate: '2027-01-15',
      status: 'CONFIRMED',
      subtotal: 0,
      miscCharges: 28000,
      taxPercent: 5,
      taxAmount: 0,
      totalAmount: 0,
      advanceReceived: 250000,
      notes: 'Traditional Kongu + Chettinad banana leaf catering. Strict zero-onion counter for 60 senior guests.',
      createdAt: '2026-12-18T10:00:00.000Z',
      subEvents: [
        {
          id: 'sub-1a',
          title: 'Reception Dinner (Buffet & Live)',
          eventDate: '2027-01-14',
          shift: 'EVENING',
          startTime: '19:00',
          venueHall: 'Emerald Grand Ballroom',
          vegGuests: 450,
          nonVegGuests: 300,
          ratePerPlate: 480,
          servingStyle: 'BUFFET',
          foodItemIds: ['fd-biryani', 'fd-chkcurry', 'fd-chapati', 'fd-dosa'],
          specialNotes: 'Live masala dosa counter + Dum Biryani handi seal-open at 8:00 PM',
        },
        {
          id: 'sub-1b',
          title: 'Muhurtham Morning Tiffin',
          eventDate: '2027-01-15',
          shift: 'MORNING',
          startTime: '07:30',
          venueHall: 'Lotus Dining Hall',
          vegGuests: 600,
          nonVegGuests: 0,
          ratePerPlate: 185,
          servingStyle: 'BANANA_LEAF',
          foodItemIds: ['fd-idli', 'fd-pongal', 'fd-poori'],
          specialNotes: 'Pure ghee ven pongal with roasted cashews & hot filter coffee',
        },
        {
          id: 'sub-1c',
          title: 'Kalyana Virundhu Lunch',
          eventDate: '2027-01-15',
          shift: 'AFTERNOON',
          startTime: '12:30',
          venueHall: 'Lotus Dining Hall',
          vegGuests: 950,
          nonVegGuests: 0,
          ratePerPlate: 320,
          servingStyle: 'BANANA_LEAF',
          foodItemIds: ['fd-vegmeal', 'fd-idli'],
          specialNotes: 'Traditional 21-item banana leaf feast across 4 dining batches',
        },
      ],
    }),
    recalcBookingTotals({
      id: 'evt-2',
      bookingNumber: 'EVT-2027-002',
      title: 'Apex Tech Annual Day Gala',
      eventType: 'CORPORATE_EVENT',
      clientName: 'Apex Cloud Systems',
      clientPhone: '+91 98401 44123',
      clientEmail: 'events@apexcloud.in',
      venueName: 'ITC Grand Chola Annex',
      city: 'Chennai',
      startDate: '2027-01-22',
      endDate: '2027-01-22',
      status: 'QUOTED',
      subtotal: 0,
      miscCharges: 12000,
      taxPercent: 5,
      taxAmount: 0,
      totalAmount: 0,
      advanceReceived: 0,
      notes: 'Annual townhall lunch + evening networking dinner with custom dessert counter.',
      createdAt: '2026-12-24T11:30:00.000Z',
      subEvents: [
        {
          id: 'sub-2a',
          title: 'Executive Townhall Lunch',
          eventDate: '2027-01-22',
          shift: 'AFTERNOON',
          startTime: '13:00',
          venueHall: 'Summit Hall B',
          vegGuests: 220,
          nonVegGuests: 180,
          ratePerPlate: 420,
          servingStyle: 'BUFFET',
          foodItemIds: ['fd-vegmeal', 'fd-biryani', 'fd-chkcurry'],
          specialNotes: 'Include allergen display cards for Dairy/Gluten/Nuts',
        },
      ],
    }),
    recalcBookingTotals({
      id: 'evt-3',
      bookingNumber: 'EVT-2026-098',
      title: 'Sri Lakshmi Grihapravesam',
      eventType: 'HOUSEWARMING',
      clientName: 'Balaji Venkataraman',
      clientPhone: '+91 97890 12345',
      venueName: 'Adyar Residence Lawn',
      city: 'Chennai',
      startDate: '2026-12-30',
      endDate: '2026-12-30',
      status: 'CONFIRMED',
      subtotal: 0,
      miscCharges: 5000,
      taxPercent: 5,
      taxAmount: 0,
      totalAmount: 0,
      advanceReceived: 35000,
      notes: 'Homestyle sattvic breakfast and lunch without garlic.',
      createdAt: '2026-12-20T09:15:00.000Z',
      subEvents: [
        {
          id: 'sub-3a',
          title: 'Morning Puja Breakfast',
          eventDate: '2026-12-30',
          shift: 'MORNING',
          startTime: '08:00',
          venueHall: 'Lawn Canopy',
          vegGuests: 180,
          nonVegGuests: 0,
          ratePerPlate: 210,
          servingStyle: 'BANANA_LEAF',
          foodItemIds: ['fd-idli', 'fd-pongal', 'fd-dosa'],
          specialNotes: 'Serve hot on fresh Thalai Vazhai Ilai',
        },
      ],
    }),
  ];

  readonly equipment: EquipmentItemRecord[] = [
    { id: 'eq-1', code: 'EQ-CHAF-01', name: 'SS Hydraulic Chafing Dish (8L)', tamilName: 'ஸ்டீல் சாஃபிங் டிஷ் (8லி)', category: 'CHAFING_DISHES', ownership: 'OWN', totalQuantity: 60, availableQuantity: 42, rentalRatePerEvent: 180, replacementCost: 3500, unit: 'pcs', storageLocation: 'Store Rack A1' },
    { id: 'eq-2', code: 'EQ-DEGC-01', name: 'Heavy Aluminum Biryani Handi (100pax)', tamilName: 'பிரியாணி டபரா / அண்டா (100நபர்)', category: 'COOKING_BULK', ownership: 'OWN', totalQuantity: 18, availableQuantity: 12, rentalRatePerEvent: 450, replacementCost: 8500, unit: 'pcs', storageLocation: 'Heavy Bay 2' },
    { id: 'eq-3', code: 'EQ-IDLI-01', name: 'Commercial Idli Steamer Rack (120pcs)', tamilName: 'இட்லி ஸ்டீமர் செட்', category: 'COOKING_BULK', ownership: 'OWN', totalQuantity: 12, availableQuantity: 10, rentalRatePerEvent: 350, replacementCost: 9200, unit: 'set', storageLocation: 'Tiffin Bay' },
    { id: 'eq-4', code: 'EQ-SERV-01', name: 'SS Serving Bucket & Ladle Set', tamilName: 'ஸ்டீல் வாளி & கரண்டி செட்', category: 'SERVING_VESSELS', ownership: 'OWN', totalQuantity: 90, availableQuantity: 65, rentalRatePerEvent: 45, replacementCost: 650, unit: 'set', storageLocation: 'Store Rack B2' },
    { id: 'eq-5', code: 'EQ-PLAT-01', name: 'Bone China Buffet Dinner Plate', tamilName: 'பஃபே சாப்பாட்டு தட்டு', category: 'PLATES_CUTLERY', ownership: 'RENTED', totalQuantity: 1200, availableQuantity: 800, rentalRatePerEvent: 8, replacementCost: 160, unit: 'pcs', storageLocation: 'Crockery Crate C1' },
    { id: 'eq-6', code: 'EQ-HOTB-01', name: 'Insulated Cambro Hot-Box (60L)', tamilName: 'ஹாட் பாக்ஸ் / கேம்ப்ரோ (60லி)', category: 'TRANSPORT_HOTBOX', ownership: 'OWN', totalQuantity: 28, availableQuantity: 20, rentalRatePerEvent: 250, replacementCost: 6800, unit: 'pcs', storageLocation: 'Dispatch Dock' },
    { id: 'eq-7', code: 'EQ-TABL-01', name: '6ft Stainless Buffet Table + Frill', tamilName: 'பஃபே மேஜை & துணி', category: 'FURNITURE', ownership: 'OWN', totalQuantity: 35, availableQuantity: 25, rentalRatePerEvent: 300, replacementCost: 4200, unit: 'pcs', storageLocation: 'Hall Yard' },
    { id: 'eq-8', code: 'EQ-VILK-01', name: 'Traditional Brass Kuthu Vilakku (5ft)', tamilName: 'பித்தளை குத்து விளக்கு (5அடி)', category: 'DISPLAY_DECOR', ownership: 'OWN', totalQuantity: 8, availableQuantity: 6, rentalRatePerEvent: 850, replacementCost: 14000, unit: 'pair', storageLocation: 'Display Room' },
  ];

  readonly dispatches: EquipmentDispatchRecord[] = [
    {
      id: 'dsp-1',
      challanNumber: 'GP-2026-0041',
      eventBookingId: 'evt-3',
      vehicleNumber: 'TN-07-CQ-4821',
      supervisorName: 'Senthil Nathan',
      dispatchDate: '2026-12-29',
      expectedReturnDate: '2026-12-31',
      status: 'DISPATCHED',
      rentalTotal: 4200,
      breakageCharge: 0,
      notes: 'Early morning setup at Adyar residence lawn.',
      lines: [
        { equipmentItemId: 'eq-1', itemName: 'SS Hydraulic Chafing Dish (8L)', tamilName: 'ஸ்டீல் சாஃபிங் டிஷ் (8லி)', dispatchedQty: 8, returnedQty: 0, damagedQty: 0, missingQty: 0, rentalCharge: 1440, breakageCost: 0 },
        { equipmentItemId: 'eq-4', itemName: 'SS Serving Bucket & Ladle Set', tamilName: 'ஸ்டீல் வாளி & கரண்டி செட்', dispatchedQty: 12, returnedQty: 0, damagedQty: 0, missingQty: 0, rentalCharge: 540, breakageCost: 0 },
        { equipmentItemId: 'eq-6', itemName: 'Insulated Cambro Hot-Box (60L)', tamilName: 'ஹாட் பாக்ஸ் / கேம்ப்ரோ (60லி)', dispatchedQty: 6, returnedQty: 0, damagedQty: 0, missingQty: 0, rentalCharge: 1500, breakageCost: 0 },
      ],
    },
  ];

  readonly agencies: CateringAgencyRecord[] = [
    { id: 'ag-1', code: 'AG-ROYAL', name: 'Royal Boys Serving Crew', category: 'SERVING_CREW', contactPerson: 'Prabhu M', phone: '+91 98407 11220', billingModel: 'PER_STAFF', defaultRate: 750, rating: 4.8, city: 'Chennai' },
    { id: 'ag-2', code: 'AG-CHET', name: 'Karaikudi Master Chefs Guild', category: 'HIRED_CHEFS', contactPerson: 'Chockalingam S', phone: '+91 98407 22331', billingModel: 'FIXED_EVENT', defaultRate: 18500, rating: 4.9, city: 'Chennai' },
    { id: 'ag-3', code: 'AG-LIVE', name: 'Namma Dosa & Chaat Live Counters', category: 'LIVE_COUNTER', contactPerson: 'Suresh Babu', phone: '+91 98407 33442', billingModel: 'PER_PLATE', defaultRate: 48, rating: 4.6, city: 'Chennai' },
    { id: 'ag-4', code: 'AG-CLEAN', name: 'Sparkle Banquet Utility Team', category: 'CLEANING_UTILITY', contactPerson: 'Ravi Kumar', phone: '+91 98407 44553', billingModel: 'PER_STAFF', defaultRate: 550, rating: 4.4, city: 'Sriperumbudur' },
  ];

  readonly allocations: EventAgencyAllocationRecord[] = [
    { id: 'al-1', eventBookingId: 'evt-1', subEventId: 'sub-1a', agencyId: 'ag-1', agencyName: 'Royal Boys Serving Crew', headcountOrPlates: 32, agreedRate: 750, totalCost: 24000, roleDescription: 'Buffet & banana-leaf captains + servers', status: 'CONFIRMED' },
    { id: 'al-2', eventBookingId: 'evt-1', subEventId: 'sub-1c', agencyId: 'ag-2', agencyName: 'Karaikudi Master Chefs Guild', headcountOrPlates: 1, agreedRate: 18500, totalCost: 18500, roleDescription: 'Traditional 21-item virundhu cook team', status: 'ASSIGNED' },
    { id: 'al-3', eventBookingId: 'evt-1', subEventId: 'sub-1a', agencyId: 'ag-3', agencyName: 'Namma Dosa & Chaat Live Counters', headcountOrPlates: 400, agreedRate: 48, totalCost: 19200, roleDescription: 'Live roast & podi dosa stall', status: 'CONFIRMED' },
  ];

  constructor(private readonly erp: ErpStateService) {}

  createBooking(input: {
    title: string;
    eventType: EventType;
    clientName: string;
    clientPhone: string;
    clientEmail?: string;
    venueName: string;
    city: string;
    startDate: string;
    endDate: string;
    advanceReceived: number;
    taxPercent: number;
    miscCharges: number;
    leadId?: string;
    notes: string;
    subEvents: Array<Omit<SubEventRecord, 'id'>>;
  }): EventBookingRecord {
    const rec = recalcBookingTotals({
      id: `evt_${crypto.randomUUID().slice(0, 8)}`,
      bookingNumber: `EVT-2027-${String(this.bookings.length + 1).padStart(3, '0')}`,
      ...input,
      status: input.advanceReceived > 0 ? 'CONFIRMED' : 'ENQUIRY',
      subtotal: 0,
      taxAmount: 0,
      totalAmount: 0,
      subEvents: input.subEvents.map((se) => ({ ...se, id: `sub_${crypto.randomUUID().slice(0, 6)}` })),
      createdAt: new Date().toISOString(),
    });
    this.bookings.unshift(rec);
    return rec;
  }

  addSubEvent(bookingId: string, sub: Omit<SubEventRecord, 'id'>): EventBookingRecord | null {
    const idx = this.bookings.findIndex((b) => b.id === bookingId);
    if (idx < 0) return null;
    const target = this.bookings[idx];
    target.subEvents.push({ ...sub, id: `sub_${crypto.randomUUID().slice(0, 6)}` });
    const updated = recalcBookingTotals(target);
    this.bookings[idx] = updated;
    return updated;
  }

  calculateCombinedRawMaterials(bookingId: string) {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) return null;

    const totals = new Map<
      string,
      {
        inventoryItemId: string;
        itemName: string;
        category: string;
        unit: string;
        requiredQty: number;
        availableQty: number;
        shortageQty: number;
        unitCost: number;
        estimatedCost: number;
      }
    >();

    for (const se of booking.subEvents) {
      const guests = se.vegGuests + se.nonVegGuests;
      for (const foodId of se.foodItemIds) {
        const recipe = this.erp.recipes.find((r) => r.foodItemId === foodId);
        if (!recipe) continue;
        const factor = guests / Math.max(1, recipe.yieldServings);
        for (const item of recipe.items) {
          const inv = this.erp.inventory.find((i) => i.id === item.inventoryItemId);
          const req = item.quantityPerYield * factor * (1 + item.wastageBufferPercent / 100);
          const prev = totals.get(item.inventoryItemId);
          const totalReq = round2((prev?.requiredQty ?? 0) + req);
          const avail = inv?.currentQuantity ?? 0;
          const unitCost = inv?.unitCost ?? 0;
          totals.set(item.inventoryItemId, {
            inventoryItemId: item.inventoryItemId,
            itemName: inv?.name ?? item.itemName,
            category: inv?.category ?? 'OTHER',
            unit: item.unit,
            requiredQty: totalReq,
            availableQty: avail,
            shortageQty: round2(Math.max(0, totalReq - avail)),
            unitCost,
            estimatedCost: round2(totalReq * unitCost),
          });
        }
      }
    }

    const lines = Array.from(totals.values()).sort((a, b) => a.category.localeCompare(b.category));
    const totalFoodCost = round2(lines.reduce((s, l) => s + l.estimatedCost, 0));
    const shortageCost = round2(lines.reduce((s, l) => s + l.shortageQty * l.unitCost, 0));
    return { bookingId, bookingNumber: booking.bookingNumber, lines, totalFoodCost, shortageCost };
  }

  computeEventPnL(bookingId: string) {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) return null;
    const raw = this.calculateCombinedRawMaterials(bookingId)!;
    const agencyCost = round2(
      this.allocations.filter((a) => a.eventBookingId === bookingId).reduce((s, a) => s + a.totalCost, 0),
    );
    const equipmentCost = round2(
      this.dispatches
        .filter((d) => d.eventBookingId === bookingId)
        .reduce((s, d) => s + d.rentalTotal + d.breakageCharge, 0),
    );
    const totalGuests = booking.subEvents.reduce((s, se) => s + se.vegGuests + se.nonVegGuests, 0);
    const revenue = booking.totalAmount;
    const totalCost = round2(raw.totalFoodCost + agencyCost + equipmentCost + booking.miscCharges * 0.6);
    const netProfit = round2(revenue - totalCost);
    const marginPct = revenue > 0 ? round2((netProfit / revenue) * 100) : 0;
    return {
      bookingId,
      bookingNumber: booking.bookingNumber,
      title: booking.title,
      totalGuests,
      revenue,
      foodCost: raw.totalFoodCost,
      agencyCost,
      equipmentCost,
      overheadEst: round2(booking.miscCharges * 0.6),
      totalCost,
      netProfit,
      marginPct,
      balanceDue: round2(Math.max(0, revenue - booking.advanceReceived)),
    };
  }

  dispatchEquipment(input: {
    eventBookingId: string;
    vehicleNumber?: string;
    supervisorName: string;
    dispatchDate: string;
    expectedReturnDate: string;
    notes: string;
    lines: Array<{ equipmentItemId: string; dispatchedQty: number }>;
  }): EquipmentDispatchRecord {
    const lines: EquipmentDispatchLineRecord[] = input.lines.map((l) => {
      const item = this.equipment.find((e) => e.id === l.equipmentItemId);
      if (item) {
        item.availableQuantity = Math.max(0, item.availableQuantity - l.dispatchedQty);
      }
      return {
        equipmentItemId: l.equipmentItemId,
        itemName: item?.name ?? l.equipmentItemId,
        tamilName: item?.tamilName,
        dispatchedQty: l.dispatchedQty,
        returnedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        rentalCharge: round2((item?.rentalRatePerEvent ?? 0) * l.dispatchedQty),
        breakageCost: 0,
      };
    });
    const rentalTotal = round2(lines.reduce((s, l) => s + l.rentalCharge, 0));
    const rec: EquipmentDispatchRecord = {
      id: `dsp_${crypto.randomUUID().slice(0, 8)}`,
      challanNumber: `GP-2027-${String(this.dispatches.length + 42).padStart(4, '0')}`,
      eventBookingId: input.eventBookingId,
      vehicleNumber: input.vehicleNumber,
      supervisorName: input.supervisorName,
      dispatchDate: input.dispatchDate,
      expectedReturnDate: input.expectedReturnDate,
      status: 'DISPATCHED',
      rentalTotal,
      breakageCharge: 0,
      notes: input.notes,
      lines,
    };
    this.dispatches.unshift(rec);
    return rec;
  }

  processEquipmentReturn(
    dispatchId: string,
    input: {
      returnDate: string;
      notes?: string;
      lines: Array<{ equipmentItemId: string; returnedQty: number; damagedQty: number; missingQty: number }>;
    },
  ): EquipmentDispatchRecord | null {
    const rec = this.dispatches.find((d) => d.id === dispatchId);
    if (!rec) return null;
    let totalBreakage = 0;
    let allSettled = true;
    for (const upd of input.lines) {
      const line = rec.lines.find((l) => l.equipmentItemId === upd.equipmentItemId);
      const item = this.equipment.find((e) => e.id === upd.equipmentItemId);
      if (!line) continue;
      const deltaReturned = Math.max(0, upd.returnedQty - line.returnedQty);
      if (item && deltaReturned > 0) {
        item.availableQuantity = Math.min(item.totalQuantity, item.availableQuantity + deltaReturned);
      }
      line.returnedQty = upd.returnedQty;
      line.damagedQty = upd.damagedQty;
      line.missingQty = upd.missingQty;
      line.breakageCost = round2((upd.damagedQty + upd.missingQty) * (item?.replacementCost ?? 500));
      totalBreakage += line.breakageCost;
      if (upd.returnedQty + upd.damagedQty + upd.missingQty < line.dispatchedQty) {
        allSettled = false;
      }
    }
    rec.returnDate = input.returnDate;
    rec.breakageCharge = round2(totalBreakage);
    if (input.notes) rec.notes = input.notes;
    rec.status = allSettled ? 'RETURNED' : 'PARTIAL_RETURN';
    return rec;
  }
}
