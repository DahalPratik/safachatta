import { useEffect, useState, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { supabase } from '@/services/supabase';

const CITIZEN_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

const INORGANIC_RATE = -20;
const RECYCLABLE_RATE = 12;

interface Citizen {
  id: string;
  full_name: string;
  phone_number: string;
  ward: string;
  account_type: string;
  wallet_balance: number;
  avatar_url: string | null;
}

async function recalcAndPersistBalance(): Promise<number | null> {
  const { data: wtxs } = await supabase
    .from('wallet_transactions')
    .select('amount')
    .eq('citizen_id', CITIZEN_ID);

  const total = (wtxs ?? []).reduce((sum, tx) => sum + Number(tx.amount), 0);

  await supabase
    .from('citizens')
    .update({ wallet_balance: total })
    .eq('id', CITIZEN_ID);

  return total;
}

export function useCitizen() {
  const [citizen, setCitizen] = useState<Citizen | null>(null);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchProfile = useCallback(async () => {
    const { data, error } = await supabase
      .from('citizens')
      .select('id, full_name, phone_number, ward, account_type, wallet_balance, avatar_url')
      .eq('id', CITIZEN_ID)
      .single();
    if (data) setCitizen(data);
    if (error) console.warn('fetchCitizen error:', error.message);
    setLoading(false);
  }, []);

  const recalcFromWaste = useCallback(async () => {
    const { data: txs } = await supabase
      .from('waste_transactions')
      .select('qr_code_id, weight_kg')
      .eq('citizen_id', CITIZEN_ID);

    if (!txs) return;

    const { data: wtxs } = await supabase
      .from('wallet_transactions')
      .select('id, citizen_id, amount, description')
      .eq('citizen_id', CITIZEN_ID);

    for (const tx of txs) {
      const alreadyLogged = (wtxs ?? []).some(
        (w) => w.description && w.description.includes(tx.qr_code_id),
      );
      if (alreadyLogged) continue;

      let bagType = 'ORGANIC';
      if (tx.qr_code_id.includes('INORGANIC')) bagType = 'INORGANIC';
      else if (tx.qr_code_id.includes('RECYCLABLE')) bagType = 'RECYCLABLE';

      let impact = 0;
      if (bagType === 'INORGANIC') impact = -(tx.weight_kg * 20);
      else if (bagType === 'RECYCLABLE') impact = tx.weight_kg * 12;

      if (impact !== 0) {
        await supabase.from('wallet_transactions').insert({
          citizen_id: CITIZEN_ID,
          type: impact > 0 ? 'disposal_credit' : 'fine_debit',
          amount: impact,
          description: `synced: ${tx.qr_code_id} ${tx.weight_kg}kg`,
        });
      }
    }

    const newBalance = await recalcAndPersistBalance();
    if (newBalance !== null) {
      setCitizen((prev) => (prev ? { ...prev, wallet_balance: newBalance } : prev));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchProfile();

    const wasteChannel = supabase
      .channel('waste-realtime-home')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'waste_transactions', filter: `citizen_id=eq.${CITIZEN_ID}` },
        () => { if (!cancelled) recalcFromWaste(); },
      )
      .subscribe((s) => { if (!cancelled) console.log('[Realtime] waste_transactions (home):', s); });

    const walletChannel = supabase
      .channel('wallet-realtime-home')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wallet_transactions', filter: `citizen_id=eq.${CITIZEN_ID}` },
        () => { if (!cancelled) fetchProfile(); },
      )
      .subscribe((s) => { if (!cancelled) console.log('[Realtime] wallet_transactions (home):', s); });

    const citizensChannel = supabase
      .channel('citizens-realtime-home')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'citizens', filter: `id=eq.${CITIZEN_ID}` },
        (payload) => { if (!cancelled && payload.new) setCitizen((prev) => prev ? { ...prev, ...(payload.new as Partial<Citizen>) } : prev); },
      )
      .subscribe((s) => { if (!cancelled) console.log('[Realtime] citizens (home):', s); });

    intervalRef.current = setInterval(() => { if (!cancelled) fetchProfile(); }, 15000);

    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active' && !cancelled) fetchProfile();
    });

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
      sub.remove();
      supabase.removeChannel(wasteChannel);
      supabase.removeChannel(walletChannel);
      supabase.removeChannel(citizensChannel);
    };
  }, [fetchProfile, recalcFromWaste]);

  const refresh = useCallback(async () => {
    await fetchProfile();
  }, [fetchProfile]);

  return { citizen, loading, refresh };
}
