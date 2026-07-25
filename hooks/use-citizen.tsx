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
    return data;
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchProfile();

    const channel = supabase
      .channel('citizen-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'citizens',
          filter: `id=eq.${CITIZEN_ID}`,
        },
        (payload) => {
          if (!cancelled && payload.new) {
            setCitizen((prev) =>
              prev ? { ...prev, ...(payload.new as Partial<Citizen>) } : prev,
            );
          }
        },
      )
      .subscribe((status) => {
        if (!cancelled) {
          console.log('[Realtime] Channel status:', status);
        }
      });

    intervalRef.current = setInterval(() => {
      if (!cancelled) fetchProfile();
    }, 15000);

    const handleAppState = (next: AppStateStatus) => {
      if (next === 'active' && !cancelled) fetchProfile();
    };
    const sub = AppState.addEventListener('change', handleAppState);

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
      sub.remove();
      supabase.removeChannel(channel);
    };
  }, [fetchProfile]);

  const refresh = useCallback(async () => {
    await fetchProfile();
  }, [fetchProfile]);

  return { citizen, loading, refresh };
}
