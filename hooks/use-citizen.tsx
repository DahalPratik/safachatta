import { useEffect, useState, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { supabase } from '@/services/supabase';

const CITIZEN_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

interface Citizen {
  id: string;
  full_name: string;
  phone_number: string;
  ward: string;
  account_type: string;
  wallet_balance: number;
  avatar_url: string | null;
}

function computeWalletBalance(
  recharges: { amount: number }[],
  wasteTxs: { qr_code_id: string; weight_kg: number }[],
): number {
  let balance = recharges.reduce((s, tx) => s + Number(tx.amount), 0);
  for (const tx of wasteTxs) {
    if (tx.qr_code_id.includes('INORGANIC')) balance -= Number(tx.weight_kg) * 20;
    else if (tx.qr_code_id.includes('RECYCLABLE')) balance += Number(tx.weight_kg) * 12;
  }
  return Math.round(balance * 100) / 100;
}

export function useCitizen() {
  const [citizen, setCitizen] = useState<Citizen | null>(null);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchProfile = useCallback(async () => {
    const [profileRes, wasteRes, wtxRes] = await Promise.all([
      supabase
        .from('citizens')
        .select('id, full_name, phone_number, ward, account_type, avatar_url')
        .eq('id', CITIZEN_ID)
        .single(),
      supabase
        .from('waste_transactions')
        .select('qr_code_id, weight_kg')
        .eq('citizen_id', CITIZEN_ID),
      supabase
        .from('wallet_transactions')
        .select('type, amount')
        .eq('citizen_id', CITIZEN_ID),
    ]);

    if (profileRes.error) console.warn('fetchCitizen error:', profileRes.error.message);

    if (profileRes.data) {
      const recharges = (wtxRes.data ?? []).filter((tx) => tx.type === 'recharge');
      const wallet_balance = computeWalletBalance(recharges, wasteRes.data ?? []);
      setCitizen({ ...profileRes.data, wallet_balance });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchProfile();

    const wasteChannel = supabase
      .channel('waste-home')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'waste_transactions', filter: `citizen_id=eq.${CITIZEN_ID}` },
        () => { if (!cancelled) fetchProfile(); },
      )
      .subscribe((s) => { if (!cancelled) console.log('[Realtime] waste (home):', s); });

    const walletChannel = supabase
      .channel('wallet-home')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wallet_transactions', filter: `citizen_id=eq.${CITIZEN_ID}` },
        () => { if (!cancelled) fetchProfile(); },
      )
      .subscribe((s) => { if (!cancelled) console.log('[Realtime] wallet (home):', s); });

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
    };
  }, [fetchProfile]);

  const refresh = useCallback(async () => {
    await fetchProfile();
  }, [fetchProfile]);

  return { citizen, loading, refresh };
}
