'use client';

import { useEffect, useRef } from 'react';
import { useAccess } from '@/components/AccessProvider';
import { useAuth } from '@/components/AuthProvider';
import { COUNTERS_VERSION, initCounters } from '@/lib/backfill';
import { syncGuestData } from '@/lib/sync';

/**
 * Один раз за вход переносит гостевые данные в аккаунт. Ждёт профиль:
 * без него перенос некуда записывать, а локальные данные должны сохраниться.
 */
export default function UserDataSync() {
  const { user } = useAuth();
  const { ready, profile } = useAccess();
  const started = useRef(new Set<string>());

  useEffect(() => {
    if (!user || !ready || !profile || started.current.has(user.uid)) return;
    started.current.add(user.uid);
    void (async () => {
      try {
        if (profile.countersVersion < COUNTERS_VERSION) await initCounters(user.uid);
        await syncGuestData(user.uid);
      } catch {
        /* не удалось — локальные данные остаются и перенесутся позже */
        started.current.delete(user.uid);
      }
    })();
  }, [user, ready, profile]);

  return null;
}
