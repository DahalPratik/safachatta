-- Fix RLS policies for app without authentication
-- Run this in Supabase SQL Editor

-- Citizens: public read (app has no login, auth.uid() is null)
DROP POLICY IF EXISTS "citizens_select_own" ON citizens;
DROP POLICY IF EXISTS "citizens_select_public" ON citizens;
CREATE POLICY "citizens_select_public" ON citizens
  FOR SELECT USING (true);

-- QR bags: public read for demo
DROP POLICY IF EXISTS "qr_bags_select_own" ON qr_bags;
CREATE POLICY "qr_bags_select_public" ON qr_bags
  FOR SELECT USING (true);

-- Waste transactions: public read for demo
DROP POLICY IF EXISTS "waste_tx_select_own" ON waste_transactions;
CREATE POLICY "waste_tx_select_public" ON waste_transactions
  FOR SELECT USING (true);

-- Wallet transactions: public read for demo
DROP POLICY IF EXISTS "wallet_tx_select_own" ON wallet_transactions;
DROP POLICY IF EXISTS "wallet_tx_insert_own" ON wallet_transactions;
CREATE POLICY "wallet_tx_select_public" ON wallet_transactions
  FOR SELECT USING (true);
CREATE POLICY "wallet_tx_insert_public" ON wallet_transactions
  FOR INSERT WITH CHECK (true);

-- Citizens: allow RPC to update wallet_balance
DROP POLICY IF EXISTS "citizens_update_own" ON citizens;
CREATE POLICY "citizens_update_all" ON citizens
  FOR UPDATE USING (true);

-- Orders: public read for demo
DROP POLICY IF EXISTS "orders_select_own" ON orders;
CREATE POLICY "orders_select_public" ON orders
  FOR SELECT USING (true);

-- Reports: public read for demo
DROP POLICY IF EXISTS "reports_select_own" ON reports;
CREATE POLICY "reports_select_public" ON reports
  FOR SELECT USING (true);

-- Ensure realtime is enabled
ALTER PUBLICATION supabase_realtime ADD TABLE citizens;
ALTER PUBLICATION supabase_realtime ADD TABLE waste_transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE wallet_transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
