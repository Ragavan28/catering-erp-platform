import type {
  AgencyCategory,
  EquipmentCategory,
  EventBookingStatus,
  EventType,
  SubEventShift,
} from '@catering-erp/contracts';

export interface ClientSubEvent {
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

export interface ClientEventBooking {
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
  subEvents: ClientSubEvent[];
  createdAt: string;
}

export interface ClientEquipmentItem {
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

export interface ClientEquipmentDispatchLine {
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

export interface ClientEquipmentDispatch {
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
  lines: ClientEquipmentDispatchLine[];
}

export interface ClientCateringAgency {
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

export interface ClientEventAgencyAllocation {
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

export interface RawMaterialSheetLine {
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
