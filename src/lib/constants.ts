import type {
  BuyerLeadStatus,
  DocumentStatus,
  EnquirySource,
  KeralaDistrict,
  LeadQuality,
  PricingUnit,
  PropertyStatus,
  PropertyType,
  RoadAccessType,
  SellerLeadStatus,
  TeamMember,
} from "@/types/crm";

export const KERALA_DISTRICTS: KeralaDistrict[] = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
];

export const PROPERTY_TYPES: PropertyType[] = [
  "Residential Land",
  "House/Villa",
  "Flat/Apartment",
  "Agricultural/Plantation Land",
  "Commercial Plot/Building",
];

export const LEAD_QUALITIES: LeadQuality[] = ["Hot", "Warm", "Cold"];

export const BUYER_STATUSES: BuyerLeadStatus[] = [
  "New",
  "Contacted",
  "Site Visit Scheduled",
  "Negotiation",
  "Closed",
  "Dropped",
];

export const SELLER_STATUSES: SellerLeadStatus[] = [
  "New",
  "Contacted",
  "Inspection Scheduled",
  "Listed",
  "Under Offer",
  "Sold",
  "Dropped",
];

export const DOCUMENT_STATUSES: DocumentStatus[] = [
  "Clear Title",
  "Pending Verification",
  "Encumbrance Issue",
];

export const PROPERTY_STATUSES: PropertyStatus[] = [
  "To Buy",
  "Currently Selling",
  "Under Offer",
  "Sold Out",
];

export const ROAD_ACCESS_TYPES: RoadAccessType[] = [
  "Tar Road",
  "Highway Frontage",
  "Lorry Site",
  "Pocket Road",
  "Private Road",
];

export const PRICING_UNITS: PricingUnit[] = ["Per Cent", "Per Acre", "Total"];

export const ENQUIRY_SOURCES: EnquirySource[] = [
  "Instagram/Facebook Ad",
  "Google Business",
  "Website",
  "Broker Referral",
  "Walk-in",
  "Direct Call",
];

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "staff-1",
    name: "Prime Dealz",
    role: "admin",
    phone: "+91 98470 11223",
    email: "admin@primedealz.in",
  },
  {
    id: "staff-2",
    name: "Sneha Nair",
    role: "staff",
    phone: "+91 98950 44556",
    email: "sneha@primedealz.in",
  },
  {
    id: "staff-3",
    name: "Faisal Rahman",
    role: "staff",
    phone: "+91 94471 77889",
    email: "faisal@primedealz.in",
  },
  {
    id: "staff-4",
    name: "Deepa Krishnan",
    role: "staff",
    phone: "+91 97452 33445",
    email: "deepa@primedealz.in",
  },
];
