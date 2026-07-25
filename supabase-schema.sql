-- ============================================================
-- SAFACHATTA — Supabase Schema & Seed Data
-- Paste this entire script into Supabase SQL Editor and Run.
-- ============================================================

-- 0. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ────────────────────────────────────────────
-- 1. CITIZENS / ACCOUNTS
--    wallet_balance lives here directly so
--    process_bag_scan RPC can deduct in-place.
-- ────────────────────────────────────────────
CREATE TABLE citizens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  ward TEXT NOT NULL DEFAULT 'Ward 4',
  account_type TEXT NOT NULL DEFAULT 'civilian'
    CHECK (account_type IN ('civilian', 'facility')),
  avatar_url TEXT,
  mpin_hash TEXT NOT NULL DEFAULT '1234',
  wallet_balance DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
  biometric_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- 2. QR BAGS
-- ────────────────────────────────────────────
CREATE TABLE qr_bags (
  qr_code_id TEXT PRIMARY KEY,
  citizen_id UUID NOT NULL REFERENCES citizens(id) ON DELETE CASCADE,
  bag_type TEXT NOT NULL
    CHECK (bag_type IN ('INORGANIC', 'ORGANIC', 'RECYCLABLE')),
  status TEXT NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE', 'LOST', 'STOLEN', 'DAMAGED', 'DEACTIVATED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- 3. WASTE TRANSACTIONS  (written by process_bag_scan)
-- ────────────────────────────────────────────
CREATE TABLE waste_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_id UUID NOT NULL REFERENCES citizens(id) ON DELETE CASCADE,
  qr_code_id TEXT REFERENCES qr_bags(qr_code_id),
  weight_kg DECIMAL(5, 2) NOT NULL,
  amount_impact DECIMAL(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- 4. WALLET TRANSACTIONS (recharge, purchase, rebate log)
-- ────────────────────────────────────────────
CREATE TABLE wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_id UUID NOT NULL REFERENCES citizens(id) ON DELETE CASCADE,
  type TEXT NOT NULL
    CHECK (type IN ('recharge', 'disposal_credit', 'fine_debit', 'purchase_debit', 'rebate')),
  amount DECIMAL(10, 2) NOT NULL,
  description TEXT,
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- 5. COLLECTION SCHEDULES (per-ward pickup calendar)
-- ────────────────────────────────────────────
CREATE TABLE collection_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ward TEXT NOT NULL,
  collection_date DATE NOT NULL,
  collection_time TIME NOT NULL DEFAULT '07:00:00',
  status TEXT NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('upcoming', 'completed', 'skipped')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- 6. PRODUCTS (marketplace / buy items)
-- ────────────────────────────────────────────
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL
    CHECK (category IN ('manure', 'recyclables')),
  price DECIMAL(10, 2) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'per kg',
  description TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'inventory',
  in_stock BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- 7. ORDERS (marketplace purchases)
-- ────────────────────────────────────────────
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_id UUID NOT NULL REFERENCES citizens(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  total_price DECIMAL(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'placed'
    CHECK (status IN ('placed', 'processing', 'ready_for_pickup', 'completed', 'cancelled')),
  payment_method TEXT NOT NULL DEFAULT 'wallet',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- 8. REPORTS (missing / stolen bag reports)
-- ────────────────────────────────────────────
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_id UUID NOT NULL REFERENCES citizens(id) ON DELETE CASCADE,
  issue_type TEXT NOT NULL
    CHECK (issue_type IN (
      'bag_missing', 'bag_stolen', 'bag_damaged',
      'wrong_bag_type', 'bag_not_collected'
    )),
  comment TEXT,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'in_review', 'resolved')),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- 9. COLLECTION POINTS (map locations)
-- ────────────────────────────────────────────
CREATE TABLE collection_points (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude DECIMAL(9, 6) NOT NULL,
  longitude DECIMAL(9, 6) NOT NULL,
  ward TEXT NOT NULL,
  next_collection TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_qr_bags_citizen ON qr_bags(citizen_id);
CREATE INDEX idx_waste_tx_citizen ON waste_transactions(citizen_id);
CREATE INDEX idx_waste_tx_created ON waste_transactions(created_at);
CREATE INDEX idx_wallet_tx_citizen ON wallet_transactions(citizen_id);
CREATE INDEX idx_wallet_tx_type ON wallet_transactions(type);
CREATE INDEX idx_collection_schedules_ward_date ON collection_schedules(ward, collection_date);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_orders_citizen ON orders(citizen_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_reports_citizen ON reports(citizen_id);
CREATE INDEX idx_reports_status ON reports(status);

-- ============================================================
-- RLS (Row Level Security)
-- ============================================================
ALTER TABLE citizens ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_bags ENABLE ROW LEVEL SECURITY;
ALTER TABLE waste_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_points ENABLE ROW LEVEL SECURITY;

-- Wallet transactions: public read and insert for demo
DROP POLICY IF EXISTS "wallet_tx_select_own" ON wallet_transactions;
DROP POLICY IF EXISTS "wallet_tx_insert_own" ON wallet_transactions;
CREATE POLICY "wallet_tx_select_public" ON wallet_transactions
  FOR SELECT USING (true);
CREATE POLICY "wallet_tx_insert_public" ON wallet_transactions
  FOR INSERT WITH CHECK (true);

-- Citizens: public read + allow RPC updates
CREATE POLICY "citizens_select_public" ON citizens
  FOR SELECT USING (true);
CREATE POLICY "citizens_update_all" ON citizens
  FOR UPDATE USING (true);

-- QR bags: public read
CREATE POLICY "qr_bags_select_public" ON qr_bags
  FOR SELECT USING (true);

-- Waste transactions: public read
CREATE POLICY "waste_tx_select_public" ON waste_transactions
  FOR SELECT USING (true);

-- Wallet transactions: already created above

-- Collection schedules: public read
CREATE POLICY "schedules_select_public" ON collection_schedules
  FOR SELECT USING (true);

-- Products: public read
CREATE POLICY "products_select_public" ON products
  FOR SELECT USING (true);

-- Orders: public read and insert for demo
CREATE POLICY "orders_select_public" ON orders
  FOR SELECT USING (true);
CREATE POLICY "orders_insert_public" ON orders
  FOR INSERT WITH CHECK (true);

-- Reports: public read and insert for demo
CREATE POLICY "reports_select_public" ON reports
  FOR SELECT USING (true);
CREATE POLICY "reports_insert_public" ON reports
  FOR INSERT WITH CHECK (true);

-- Collection points: public read
CREATE POLICY "points_select_public" ON collection_points
  FOR SELECT USING (true);

-- ============================================================
-- REALTIME
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE citizens;
ALTER PUBLICATION supabase_realtime ADD TABLE waste_transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;

-- ============================================================
-- SEED DATA
-- ============================================================

-- Demo citizen
INSERT INTO citizens (id, phone_number, full_name, ward, account_type, mpin_hash, wallet_balance)
VALUES (
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  '9800000000',
  'Aarav Sharma',
  'Ward 4',
  'civilian',
  '1234',
  450.00
);

-- QR bags
INSERT INTO qr_bags (qr_code_id, citizen_id, bag_type)
VALUES
  ('QR_HOUSE_102_INORGANIC', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'INORGANIC'),
  ('QR_HOUSE_102_ORGANIC', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'ORGANIC'),
  ('QR_HOUSE_102_RECYCLABLE', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'RECYCLABLE');

-- Waste transaction history
INSERT INTO waste_transactions (citizen_id, qr_code_id, weight_kg, amount_impact, created_at)
VALUES
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_ORGANIC',   4.0,   0.00, NOW() - INTERVAL '7 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_INORGANIC', 2.0, -40.00, NOW() - INTERVAL '7 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_RECYCLABLE', 1.0,  12.00, NOW() - INTERVAL '7 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_ORGANIC',   5.2,   0.00, NOW() - INTERVAL '5 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_INORGANIC', 2.9, -58.00, NOW() - INTERVAL '5 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_RECYCLABLE', 1.9,  22.80, NOW() - INTERVAL '5 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_ORGANIC',   3.8,   0.00, NOW() - INTERVAL '3 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_INORGANIC', 1.5, -30.00, NOW() - INTERVAL '3 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'QR_HOUSE_102_RECYCLABLE', 2.1,  25.20, NOW() - INTERVAL '3 days');

-- Wallet transaction log
INSERT INTO wallet_transactions (citizen_id, type, amount, description, payment_method, created_at)
VALUES
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'recharge', 500.00, 'Initial top-up via eSewa', 'esewa', NOW() - INTERVAL '30 days'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'disposal_credit', 60.00, 'Recyclable waste earnings', NULL, NOW() - INTERVAL '5 days');

-- Collection schedules (Ward 4)
INSERT INTO collection_schedules (ward, collection_date, collection_time, status)
VALUES
  ('Ward 4', '2026-07-28', '07:00:00', 'upcoming'),
  ('Ward 4', '2026-07-30', '07:00:00', 'upcoming'),
  ('Ward 4', '2026-08-01', '07:00:00', 'upcoming'),
  ('Ward 4', '2026-08-04', '07:00:00', 'upcoming'),
  ('Ward 4', '2026-08-06', '07:00:00', 'upcoming'),
  ('Ward 4', '2026-08-08', '07:00:00', 'upcoming');

-- Products (marketplace)
INSERT INTO products (name, category, price, unit, description, icon_name, in_stock, sort_order)
VALUES
  ('Organic Compost Manure',  'manure',      80.00,  'per kg',     'Rich organic compost made from kitchen and garden waste.', 'eco', true, 1),
  ('Vermicompost',            'manure',      120.00, 'per kg',     'Earthworm-processed manure packed with nutrients.', 'grass', true, 2),
  ('Neem Cake Manure',        'manure',      60.00,  'per kg',     'Natural pest-repellent manure for soil enrichment.', 'park', true, 3),
  ('Vermiwash Liquid',        'manure',      150.00, 'per litre',  'Liquid fertiliser from vermicompost beds.', 'water-drop', false, 4),
  ('PET Plastic Bottles',     'recyclables', 30.00,  'per kg',     'Clean sorted PET bottles for recycling.', 'local-drink', true, 5),
  ('Old Newspapers',          'recyclables', 15.00,  'per kg',     'Dry newspapers and magazines.', 'description', true, 6),
  ('Cardboard Boxes',         'recyclables', 10.00,  'per kg',     'Flattened cardboard and cartons.', 'inventory-2', true, 7),
  ('Glass Bottles & Jars',    'recyclables', 5.00,   'per kg',     'Clear, green, and brown glass.', 'emoji_events', true, 8),
  ('Aluminium Cans',          'recyclables', 100.00, 'per kg',     'Beverage cans and clean aluminium.', 'blur-on', true, 9),
  ('Mixed Scrap Metal',       'recyclables', 45.00,  'per kg',     'Iron, steel, and mixed metals.', 'settings', false, 10);

-- Collection points (Kathmandu Ward 4)
INSERT INTO collection_points (id, name, address, latitude, longitude, ward, next_collection)
VALUES
  ('ward-office',    'Ward 4 Office Collection Point',  'Ward office road, Kathmandu',          27.7212, 85.3285, 'Ward 4', 'Tomorrow, 7:00 AM'),
  ('community-hall', 'Community Hall Drop-off',          'Baneshwor community hall',             27.7195, 85.3355, 'Ward 4', 'Tomorrow, 7:00 AM'),
  ('park-gate',      'Tundikhel Park Gate',              'Tundikhel north gate',                 27.7105, 85.3220, 'Ward 4', 'Wednesday, 7:00 AM'),
  ('school-gate',    'Model School Collection Point',    'Birendra Sainik Awasiya School gate',  27.7148, 85.3312, 'Ward 4', 'Friday, 7:00 AM');

-- ============================================================
-- RECURRING TRIGGER: auto-update updated_at on citizens
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER citizens_updated_at
  BEFORE UPDATE ON citizens
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- RPC: process_bag_scan
-- Inserts a waste transaction, updates wallet balance, and
-- logs the wallet change in wallet_transactions.
-- Rates: organic = 0, inorganic = -20/kg, recyclable = +12/kg
-- ============================================================
CREATE OR REPLACE FUNCTION process_bag_scan(
  p_qr_code_id TEXT,
  p_weight_kg  DECIMAL
)
RETURNS JSON AS $$
DECLARE
  v_citizen_id   UUID;
  v_bag_type     TEXT;
  v_amount_impact DECIMAL;
  v_new_balance  DECIMAL;
  v_description  TEXT;
  v_wallet_type  TEXT;
BEGIN
  -- Look up the QR bag
  SELECT citizen_id, bag_type
    INTO v_citizen_id, v_bag_type
    FROM qr_bags
    WHERE qr_code_id = p_qr_code_id;

  IF v_citizen_id IS NULL THEN
    RAISE EXCEPTION 'QR bag not found: %', p_qr_code_id;
  END IF;

  -- Calculate amount impact based on waste type
  CASE v_bag_type
    WHEN 'ORGANIC'   THEN v_amount_impact := 0;
    WHEN 'INORGANIC' THEN v_amount_impact := -(p_weight_kg * 20);
    WHEN 'RECYCLABLE' THEN v_amount_impact := (p_weight_kg * 12);
    ELSE v_amount_impact := 0;
  END CASE;

  -- Build description and wallet type
  v_description := p_weight_kg || ' kg ' || LOWER(v_bag_type) || ' waste disposed';
  IF v_amount_impact > 0 THEN
    v_wallet_type := 'disposal_credit';
  ELSIF v_amount_impact < 0 THEN
    v_wallet_type := 'fine_debit';
  ELSE
    v_wallet_type := 'disposal_credit';
  END IF;

  -- Insert waste transaction
  INSERT INTO waste_transactions (citizen_id, qr_code_id, weight_kg, amount_impact)
  VALUES (v_citizen_id, p_qr_code_id, p_weight_kg, v_amount_impact);

  -- Update wallet balance
  UPDATE citizens
  SET wallet_balance = wallet_balance + v_amount_impact
  WHERE id = v_citizen_id
  RETURNING wallet_balance INTO v_new_balance;

  -- Log wallet change (skip if amount is 0)
  IF v_amount_impact <> 0 THEN
    INSERT INTO wallet_transactions (citizen_id, type, amount, description)
    VALUES (v_citizen_id, v_wallet_type, v_amount_impact, v_description);
  END IF;

  RETURN json_build_object(
    'citizen_id',    v_citizen_id,
    'bag_type',      v_bag_type,
    'weight_kg',     p_weight_kg,
    'amount_impact', v_amount_impact,
    'new_balance',   v_new_balance
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- TRIGGER: sync wallet on waste_transactions changes
-- When rows are inserted / updated / deleted in the dashboard,
-- wallet_transactions and citizens.wallet_balance stay in sync.
-- ============================================================
CREATE OR REPLACE FUNCTION sync_wallet_on_waste_change()
RETURNS TRIGGER AS $$
DECLARE
  v_citizen_id    UUID;
  v_qr_code_id    TEXT;
  v_weight_kg     DECIMAL;
  v_bag_type      TEXT;
  v_amount_impact DECIMAL;
  v_wtx_id        UUID;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_citizen_id := OLD.citizen_id;
    v_qr_code_id := OLD.qr_code_id;
    v_weight_kg  := OLD.weight_kg;
  ELSE
    v_citizen_id := NEW.citizen_id;
    v_qr_code_id := NEW.qr_code_id;
    v_weight_kg  := NEW.weight_kg;
  END IF;

  SELECT bag_type INTO v_bag_type FROM qr_bags WHERE qr_code_id = v_qr_code_id;
  IF v_bag_type IS NULL THEN v_bag_type := 'ORGANIC'; END IF;

  CASE v_bag_type
    WHEN 'ORGANIC'    THEN v_amount_impact := 0;
    WHEN 'INORGANIC'  THEN v_amount_impact := -(v_weight_kg * 20);
    WHEN 'RECYCLABLE' THEN v_amount_impact := (v_weight_kg * 12);
    ELSE v_amount_impact := 0;
  END CASE;

  -- Reverse old wallet_transaction on UPDATE or DELETE
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT id INTO v_wtx_id FROM wallet_transactions
    WHERE citizen_id = v_citizen_id
      AND description ILIKE '%' || OLD.qr_code_id || '%'
    ORDER BY created_at DESC LIMIT 1;
    IF v_wtx_id IS NOT NULL THEN
      DELETE FROM wallet_transactions WHERE id = v_wtx_id;
    END IF;
  END IF;

  -- Create new wallet_transaction on INSERT or UPDATE
  IF TG_OP IN ('INSERT', 'UPDATE') AND v_amount_impact <> 0 THEN
    INSERT INTO wallet_transactions (citizen_id, type, amount, description)
    VALUES (
      v_citizen_id,
      CASE WHEN v_amount_impact > 0 THEN 'disposal_credit' ELSE 'fine_debit' END,
      v_amount_impact,
      v_weight_kg || ' kg ' || LOWER(v_bag_type) || ' waste disposed'
    );
  END IF;

  -- Recalculate wallet_balance from all wallet_transactions
  UPDATE citizens
  SET wallet_balance = COALESCE((
    SELECT SUM(amount) FROM wallet_transactions WHERE citizen_id = v_citizen_id
  ), 0)
  WHERE id = v_citizen_id;

  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_wallet_on_waste
  AFTER INSERT OR UPDATE OR DELETE ON waste_transactions
  FOR EACH ROW EXECUTE FUNCTION sync_wallet_on_waste_change();
