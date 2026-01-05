
export interface BusinessHour {
  day: string;
  open: string;
  close: string;
}

export interface PaymentDetails {
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  routingNumber?: string;
  paymentMethod: string;
  paypalEmail?: string;
  currency: string;
}

export interface ComplianceDetails {
  // Identification
  legalName: string;
  cif: string;
  entityType: string;
  fiscalAddress: string;
  city: string;
  country: string;

  // Representative
  representativeName: string;
  representativeCargo: string;
  representativeNif: string;

  // Fiscal Params
  fiscalRegime: string;
  valuationMethod: string;
  isGratuitous: boolean;

  // Logistics
  defaultCategory: string;
  defaultSanitaryState: string;
  defaultUnit: string;
  defaultWeight: number;
}

export interface StoreProfile {
  id?: string;
  userId: string;
  name: string;
  description: string;
  location: string;
  latitude?: number;
  longitude?: number;
  contactPhone: string;
  contactEmail: string;
  socialFacebook: string;
  socialInstagram: string;
  logoUrl: string;
  coverUrl: string;
  categories: string[];
  businessHours: BusinessHour[];
  paymentDetails?: PaymentDetails;
  compliance?: ComplianceDetails;
}
