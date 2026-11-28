-- Prime Dealz CRM — Kerala Real Estate CRM
-- Comprehensive PostgreSQL / Supabase Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. ENUMS
-- ==========================================

CREATE TYPE kerala_district AS ENUM (
  'Thiruvananthapuram',
  'Kollam',
  'Pathanamthitta',
  'Alappuzha',
  'Kottayam',
  'Idukki',
  'Ernakulam',
  'Thrissur',
  'Palakkad',
  'Malappuram',
  'Kozhikode',
  'Wayanad',
  'Kannur',
  'Kasaragod'
);

CREATE TYPE property_type AS ENUM (
  'Residential Land',
  'House/Villa',
  'Flat/Apartment',
  'Agricultural/Plantation Land',
  'Commercial Plot/Building'
);

CREATE TYPE lead_quality AS ENUM ('Hot', 'Warm', 'Cold');

CREATE TYPE buyer_lead_status AS ENUM (
  'New',
  'Contacted',
  'Site Visit Scheduled',
  'Negotiation',
  'Closed',
  'Dropped'
);

CREATE TYPE seller_lead_status AS ENUM (
  'New',
  'Contacted',
  'Inspection Scheduled',
  'Listed',
  'Under Offer',
  'Sold',
  'Dropped'
);

CREATE TYPE document_status AS ENUM (
  'Clear Title',
  'Pending Verification',
  'Encumbrance Issue'
);

CREATE TYPE property_status AS ENUM (
  'To Buy',
  'Currently Selling',
  'Under Offer',
  'Sold Out'
);

CREATE TYPE road_access_type AS ENUM (
  'Tar Road',
  'Highway Frontage',
  'Lorry Site',
  'Pocket Road',
  'Private Road'
);

CREATE TYPE pricing_unit AS ENUM ('Per Cent', 'Per Acre', 'Total');

CREATE TYPE enquiry_source AS ENUM (
  'Instagram/Facebook Ad',
  'Google Business',
  'Website',
  'Broker Referral',
  'Walk-in',
  'Direct Call'
);

CREATE TYPE user_role AS ENUM ('admin', 'staff');

-- ==========================================
-- 2. TABLES
-- ==========================================

-- Staff & Admin Profiles (linked to Supabase Auth)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role user_role NOT NULL DEFAULT 'staff',
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- External Agents & Brokers Directory
CREATE TABLE agents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  agency_name TEXT,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  operating_locations TEXT[] NOT NULL DEFAULT '{}',
  primary_districts kerala_district[] NOT NULL DEFAULT '{}',
  specialization TEXT,
  commission_terms TEXT DEFAULT '2% Standard',
  rating NUMERIC(2,1) NOT NULL DEFAULT 4.0 CHECK (rating >= 1 AND rating <= 5),
  is_blacklisted BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Buyer Leads
CREATE TABLE buyer_leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  preferred_locations TEXT[] NOT NULL DEFAULT '{}',
  district kerala_district NOT NULL,
  property_type property_type NOT NULL,
  area_cents NUMERIC(10,2),
  area_acres NUMERIC(10,4),
  area_sqft NUMERIC(12,2),
  preferred_unit TEXT NOT NULL DEFAULT 'Cents' CHECK (preferred_unit IN ('Cents', 'Acres', 'Sq.Ft')),
  budget_min NUMERIC(14,2) NOT NULL DEFAULT 0,
  budget_max NUMERIC(14,2) NOT NULL DEFAULT 0,
  lead_quality lead_quality NOT NULL DEFAULT 'Warm',
  status buyer_lead_status NOT NULL DEFAULT 'New',
  assigned_staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  notes TEXT,
  next_followup_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seller Leads
CREATE TABLE seller_leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  property_location TEXT NOT NULL,
  district kerala_district NOT NULL,
  area_cents NUMERIC(10,2) NOT NULL DEFAULT 0,
  area_acres NUMERIC(10,4) NOT NULL DEFAULT 0,
  property_type property_type NOT NULL,
  expected_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  pricing_unit pricing_unit NOT NULL DEFAULT 'Per Cent',
  document_status document_status NOT NULL DEFAULT 'Pending Verification',
  lead_quality lead_quality NOT NULL DEFAULT 'Warm',
  status seller_lead_status NOT NULL DEFAULT 'New',
  assigned_staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  notes TEXT,
  next_followup_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Property Code Sequence for PROP-001, PROP-002...
CREATE SEQUENCE property_code_seq START 1;

-- Property Inventory
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_code TEXT UNIQUE NOT NULL DEFAULT ('PROP-' || LPAD(nextval('property_code_seq')::TEXT, 3, '0')),
  title TEXT NOT NULL,
  description TEXT,
  location TEXT NOT NULL,
  district kerala_district NOT NULL,
  property_type property_type NOT NULL,
  status property_status NOT NULL DEFAULT 'Currently Selling',
  area_cents NUMERIC(10,2) NOT NULL DEFAULT 0,
  area_acres NUMERIC(10,4) GENERATED ALWAYS AS (ROUND(area_cents / 100.0, 4)) STORED,
  road_access road_access_type NOT NULL DEFAULT 'Tar Road',
  price NUMERIC(14,2) NOT NULL DEFAULT 0,
  pricing_unit pricing_unit NOT NULL DEFAULT 'Per Cent',
  total_price_inr NUMERIC(16,2) GENERATED ALWAYS AS (
    CASE
      WHEN pricing_unit = 'Per Cent' THEN price * area_cents
      WHEN pricing_unit = 'Per Acre' THEN price * (area_cents / 100.0)
      ELSE price
    END
  ) STORED,
  linked_seller_id UUID REFERENCES seller_leads(id) ON DELETE SET NULL,
  linked_agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
  google_maps_url TEXT,
  images TEXT[] NOT NULL DEFAULT '{}',
  video_urls TEXT[] NOT NULL DEFAULT '{}',
  sold_at TIMESTAMPTZ,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enquiries & Follow-up Tracker
CREATE TABLE enquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  enquirer_name TEXT NOT NULL,
  contact_number TEXT NOT NULL,
  source enquiry_source NOT NULL DEFAULT 'Direct Call',
  interested_property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  general_requirement TEXT,
  assigned_member_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  next_followup_at TIMESTAMPTZ,
  converted_to_type TEXT CHECK (converted_to_type IN ('buyer', 'seller')),
  converted_lead_id UUID,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Converted', 'Closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Timestamped Follow-up History Log
CREATE TABLE followup_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('enquiry', 'buyer', 'seller')),
  entity_id UUID NOT NULL,
  note TEXT NOT NULL,
  logged_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 3. INDEXES
-- ==========================================

CREATE INDEX idx_buyer_leads_district ON buyer_leads(district);
CREATE INDEX idx_buyer_leads_status ON buyer_leads(status);
CREATE INDEX idx_buyer_leads_quality ON buyer_leads(lead_quality);

CREATE INDEX idx_seller_leads_district ON seller_leads(district);
CREATE INDEX idx_seller_leads_status ON seller_leads(status);

CREATE INDEX idx_properties_district ON properties(district);
CREATE INDEX idx_properties_status ON properties(status);
CREATE INDEX idx_properties_agent ON properties(linked_agent_id);
CREATE INDEX idx_properties_code ON properties(property_code);

CREATE INDEX idx_enquiries_followup ON enquiries(next_followup_at);
CREATE INDEX idx_followup_logs_entity ON followup_logs(entity_type, entity_id);

-- ==========================================
-- 4. TRIGGERS
-- ==========================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_agents_updated BEFORE UPDATE ON agents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_buyer_leads_updated BEFORE UPDATE ON buyer_leads FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_seller_leads_updated BEFORE UPDATE ON seller_leads FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_properties_updated BEFORE UPDATE ON properties FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_enquiries_updated BEFORE UPDATE ON enquiries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==========================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ==========================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE buyer_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE followup_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check admin role
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Authenticated team members can read all CRM records
CREATE POLICY "Team read profiles" ON profiles FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Team read agents" ON agents FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Team read buyers" ON buyer_leads FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Team read sellers" ON seller_leads FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Team read properties" ON properties FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Team read enquiries" ON enquiries FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Team read followups" ON followup_logs FOR SELECT TO authenticated USING (TRUE);

-- Authenticated team members can insert & update records
CREATE POLICY "Team write agents" ON agents FOR INSERT TO authenticated WITH CHECK (TRUE);
CREATE POLICY "Team update agents" ON agents FOR UPDATE TO authenticated USING (TRUE);

CREATE POLICY "Team write buyers" ON buyer_leads FOR INSERT TO authenticated WITH CHECK (TRUE);
CREATE POLICY "Team update buyers" ON buyer_leads FOR UPDATE TO authenticated USING (TRUE);

CREATE POLICY "Team write sellers" ON seller_leads FOR INSERT TO authenticated WITH CHECK (TRUE);
CREATE POLICY "Team update sellers" ON seller_leads FOR UPDATE TO authenticated USING (TRUE);

CREATE POLICY "Team write properties" ON properties FOR INSERT TO authenticated WITH CHECK (TRUE);
CREATE POLICY "Team update properties" ON properties FOR UPDATE TO authenticated USING (TRUE);

CREATE POLICY "Team write enquiries" ON enquiries FOR INSERT TO authenticated WITH CHECK (TRUE);
CREATE POLICY "Team update enquiries" ON enquiries FOR UPDATE TO authenticated USING (TRUE);

CREATE POLICY "Team write followups" ON followup_logs FOR INSERT TO authenticated WITH CHECK (TRUE);

-- Only Admins can delete CRM records
CREATE POLICY "Admin delete agents" ON agents FOR DELETE TO authenticated USING (is_admin());
CREATE POLICY "Admin delete buyers" ON buyer_leads FOR DELETE TO authenticated USING (is_admin());
CREATE POLICY "Admin delete sellers" ON seller_leads FOR DELETE TO authenticated USING (is_admin());
CREATE POLICY "Admin delete properties" ON properties FOR DELETE TO authenticated USING (is_admin());
CREATE POLICY "Admin delete enquiries" ON enquiries FOR DELETE TO authenticated USING (is_admin());
