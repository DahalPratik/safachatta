import { supabase } from './supabase';

const CITIZEN_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

export async function fetchCitizenProfile() {
  const { data, error } = await supabase
    .from('citizens')
    .select('id, full_name, phone_number, ward, account_type, wallet_balance, avatar_url')
    .eq('id', CITIZEN_ID)
    .single();
  if (error) throw error;
  return data;
}

export async function fetchWasteTransactions() {
  const { data, error } = await supabase
    .from('waste_transactions')
    .select('id, qr_code_id, weight_kg, amount_impact, created_at')
    .eq('citizen_id', CITIZEN_ID)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchProducts(category?: 'manure' | 'recyclables') {
  let query = supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true });
  if (category) query = query.eq('category', category);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createOrder(productId: string, quantity: number, totalPrice: number) {
  const { data, error } = await supabase
    .from('orders')
    .insert({
      citizen_id: CITIZEN_ID,
      product_id: productId,
      quantity,
      total_price: totalPrice,
      status: 'placed',
      payment_method: 'wallet',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function submitReport(issueType: string, comment: string) {
  const { data, error } = await supabase
    .from('reports')
    .insert({
      citizen_id: CITIZEN_ID,
      issue_type: issueType,
      comment: comment || null,
      status: 'submitted',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchCollectionSchedules(ward: string) {
  const { data, error } = await supabase
    .from('collection_schedules')
    .select('*')
    .eq('ward', ward)
    .order('collection_date', { ascending: true });
  if (error) throw error;
  return data;
}

export async function fetchCollectionPoints() {
  const { data, error } = await supabase
    .from('collection_points')
    .select('*')
    .eq('is_active', true);
  if (error) throw error;
  return data;
}

export async function processBagScan(qrCodeId: string, weightKg: number) {
  const { data, error } = await supabase.rpc('process_bag_scan', {
    p_qr_code_id: qrCodeId,
    p_weight_kg: weightKg,
  });
  if (error) throw error;
  return data;
}
