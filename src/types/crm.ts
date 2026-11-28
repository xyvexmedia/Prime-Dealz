export type KeralaDistrict =
  | "Thiruvananthapuram"
  | "Kollam"
  | "Pathanamthitta"
  | "Alappuzha"
  | "Kottayam"
  | "Idukki"
  | "Ernakulam"
  | "Thrissur"
  | "Palakkad"
  | "Malappuram"
  | "Kozhikode"
  | "Wayanad"
  | "Kannur"
  | "Kasaragod";

export type PropertyType =
  | "Residential Land"
  | "House/Villa"
  | "Flat/Apartment"
  | "Agricultural/Plantation Land"
  | "Commercial Plot/Building";

export type LeadQuality = "Hot" | "Warm" | "Cold";

export type BuyerLeadStatus =
  | "New"
  | "Contacted"
  | "Site Visit Scheduled"
  | "Negotiation"
  | "Closed"
  | "Dropped";

export type SellerLeadStatus =
  | "New"
  | "Contacted"
  | "Inspection Scheduled"
  | "Listed"
  | "Under Offer"
  | "Sold"
  | "Dropped";

export type DocumentStatus =
  | "Clear Title"
  | "Pending Verification"
  | "Encumbrance Issue";

export type PropertyStatus =
  | "To Buy"
  | "Currently Selling"
  | "Under Offer"
  | "Sold Out";

export type RoadAccessType =
  | "Tar Road"
  | "Highway Frontage"
  | "Lorry Site"
  | "Pocket Road"
  | "Private Road";

export type PricingUnit = "Per Cent" | "Per Acre" | "Total";

export type EnquirySource =
  | "Instagram/Facebook Ad"
  | "Google Business"
  | "Website"
  | "Broker Referral"
  | "Walk-in"
  | "Direct Call";

export type UserRole = "admin" | "staff";

export interface TeamMember {
  id: string;
  name: string;
  role: UserRole;
  phone: string;
  email: string;
}

export interface BuyerLead {
  id: string;
  fullName: string;
  phone: string;
  whatsapp: string;
  preferredLocations: string[];
  district: KeralaDistrict;
  propertyType: PropertyType;
  areaCents: number;
  areaAcres: number;
  areaSqft?: number;
  preferredUnit: "Cents" | "Acres" | "Sq.Ft";
  budgetMin: number;
  budgetMax: number;
  leadQuality: LeadQuality;
  status: BuyerLeadStatus;
  assignedStaffId: string;
  notes: string;
  nextFollowupAt?: string;
  createdAt: string;
}

export interface SellerLead {
  id: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  propertyLocation: string;
  district: KeralaDistrict;
  areaCents: number;
  areaAcres: number;
  propertyType: PropertyType;
  expectedPrice: number;
  pricingUnit: PricingUnit;
  documentStatus: DocumentStatus;
  leadQuality: LeadQuality;
  status: SellerLeadStatus;
  assignedStaffId: string;
  notes: string;
  nextFollowupAt?: string;
  createdAt: string;
}

export type PlotShape =
  | "Rectangular"
  | "Square"
  | "L-Shape"
  | "Corner Plot"
  | "Irregular";

export interface Property {
  id: string;
  propertyCode: string;
  title: string;
  description: string;
  location: string;
  district: KeralaDistrict;
  propertyType: PropertyType;
  status: PropertyStatus;
  areaCents: number;
  areaAcres: number;
  roadAccess: RoadAccessType;
  price: number;
  pricingUnit: PricingUnit;
  totalPriceInr: number;
  surveyNumber?: string;
  village?: string;
  taluk?: string;
  plotShape?: PlotShape;
  plotDimensions?: string;
  documentStatus?: DocumentStatus;
  availableDocuments?: string[];
  facilities?: string[];
  linkedSellerId?: string;
  linkedAgentId?: string;
  googleMapsUrl?: string;
  images: string[];
  videoUrls: string[];
  soldAt?: string;
  createdAt: string;
}

export interface Agent {
  id: string;
  name: string;
  agencyName: string;
  phone: string;
  whatsapp: string;
  operatingLocations: string[];
  primaryDistricts: KeralaDistrict[];
  specialization: string;
  commissionTerms: string;
  rating: number;
  isBlacklisted: boolean;
  notes: string;
  createdAt: string;
}

export interface FollowUpLog {
  id: string;
  note: string;
  loggedBy: string;
  createdAt: string;
}

export interface Enquiry {
  id: string;
  enquirerName: string;
  contactNumber: string;
  source: EnquirySource;
  interestedPropertyId?: string;
  generalRequirement: string;
  assignedMemberId: string;
  nextFollowupAt: string;
  followUpLogs: FollowUpLog[];
  convertedToType?: "buyer" | "seller";
  convertedLeadId?: string;
  status: "Open" | "In Progress" | "Converted" | "Closed";
  createdAt: string;
}

export type TransactionType = "Income" | "Expense";

export interface FinanceTransaction {
  id: string;
  type: TransactionType;
  category: string;
  title: string;
  amount: number;
  date: string;
  paymentMode: "Bank Transfer" | "UPI" | "Cash" | "Cheque";
  linkedPropertyCode?: string;
  notes?: string;
  createdAt: string;
}
