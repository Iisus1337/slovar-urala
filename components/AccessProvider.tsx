'use client';

import { doc, onSnapshot } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { firebaseDb } from '@/lib/firebase';
import { hasPermission, highestRole, normalizeRole, type Permission, type Role } from '@/lib/permissions';
import { ensureProfile, subscribeProfile, type UserProfile } from '@/lib/profile';
import { claimInvite } from '@/lib/roles';

type AccessState = {
  /** Роль пользователя; null — гость. */
  role: Role | null;
  /** Проверка прав закончена — до этого не показываем «нет доступа». */
  ready: boolean;
  profile: UserProfile | null;
  isGuest: boolean;
  can: (permission: Permission) => boolean;
};

const AccessContext = createContext<AccessState | null>(null);

/**
 * Роль берётся из users/{uid}, а на переходный период — ещё и из старой
 * коллекции roles/{uid}. Побеждает более сильная роль, поэтому сотрудник
 * с legacy-документом не теряет доступ, пока профиль заполняется.
 */
export default function AccessProvider({ children }: { children: React.ReactNode }) {
  const { user, ready: authReady } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [legacy, setLegacy] = useState<Role | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [legacyReady, setLegacyReady] = useState(false);
  const attempted = useRef(new Set<string>());
  const claimed = useRef(new Set<string>());

  useEffect(() => {
    const db = firebaseDb();
    if (!user || !db) {
      setProfile(null);
      setLegacy(null);
      setProfileReady(true);
      setLegacyReady(true);
      return;
    }

    setProfile(null);
    setLegacy(null);
    setProfileReady(false);
    setLegacyReady(false);

    const stopProfile = subscribeProfile(
      user.uid,
      (next) => {
        setProfile(next);
        setProfileReady(true);
        if (!next && !attempted.current.has(user.uid)) {
          attempted.current.add(user.uid);
          void ensureProfile(user).catch(() => {
            /* правила ещё не опубликованы или нет сети — роль будет student */
          });
        }
        if (next && user.email && !claimed.current.has(user.uid)) {
          claimed.current.add(user.uid);
          void claimInvite(user.uid, user.email).catch(() => {
            /* приглашения нет — роль остаётся прежней */
          });
        }
      },
      () => setProfileReady(true),
    );

    const stopLegacy = onSnapshot(
      doc(db, 'roles', user.uid),
      (snapshot) => {
        setLegacy(snapshot.exists() ? normalizeRole(snapshot.data().role) : null);
        setLegacyReady(true);
      },
      () => setLegacyReady(true),
    );

    return () => {
      stopProfile();
      stopLegacy();
    };
  }, [user]);

  const role = useMemo<Role | null>(() => {
    if (!user) return null;
    return highestRole(profile?.role ?? null, legacy) ?? 'student';
  }, [user, profile, legacy]);

  const can = useCallback((permission: Permission) => hasPermission(role, permission), [role]);

  const value = useMemo<AccessState>(
    () => ({ role, ready: authReady && profileReady && legacyReady, profile, isGuest: !user, can }),
    [role, authReady, profileReady, legacyReady, profile, user, can],
  );

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess(): AccessState {
  const context = useContext(AccessContext);
  if (!context) throw new Error('useAccess должен использоваться внутри AccessProvider');
  return context;
}
