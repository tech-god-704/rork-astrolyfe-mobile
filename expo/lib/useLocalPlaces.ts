import { useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CITIES, nearestCity, type City } from '@/data/cities';
import { homeCityKey, savedPlacesKey } from '@/constants/storageKeys';

/** Birthplace counts as "home" by default only if one of our cities is this close. */
const DEFAULT_HOME_MAX_KM = 300;

const byName = (name: string) => CITIES.find((c) => c.name === name) ?? null;

/**
 * Where the person lives now, for everything measured "from home". Their own choice if
 * they made one (kept on this device, per account); otherwise the birthplace when a
 * listed city is close to it; otherwise unknown until they pick.
 */
export function useHomeCity(email: string, birthLat?: number | null, birthLon?: number | null) {
  const [chosen, setChosen] = useState<City | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setChosen(null);
    if (!email) {
      setLoaded(true);
      return;
    }
    setLoaded(false);
    let cancelled = false;
    AsyncStorage.getItem(homeCityKey(email))
      .then((name) => {
        if (!cancelled && name) setChosen(byName(name));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [email]);

  const fallback = useMemo(() => {
    if (birthLat == null || birthLon == null) return null;
    return nearestCity(birthLat, birthLon, DEFAULT_HOME_MAX_KM)?.city ?? null;
  }, [birthLat, birthLon]);

  const setHome = useCallback(
    (city: City) => {
      setChosen(city);
      if (email) AsyncStorage.setItem(homeCityKey(email), city.name).catch(() => {});
    },
    [email],
  );

  return { home: chosen ?? fallback, loaded, setHome };
}

export const MAX_SAVED_PLACES = 12;

/** Cities the person has starred, newest first. On this device, per account. */
export function useSavedPlaces(email: string) {
  const [saved, setSaved] = useState<City[]>([]);
  // Until the stored list has been read, a star tap would save over it.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSaved([]);
    setReady(false);
    if (!email) return;
    let cancelled = false;
    AsyncStorage.getItem(savedPlacesKey(email))
      .then((raw) => {
        if (cancelled) return;
        setReady(true);
        if (!raw) return;
        try {
          const names: unknown = JSON.parse(raw);
          if (Array.isArray(names)) {
            setSaved(names.map((n) => (typeof n === 'string' ? byName(n) : null)).filter((c): c is City => c !== null));
          }
        } catch {
          // Corrupt entry — behave as if nothing was saved.
        }
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [email]);

  const toggle = useCallback(
    (city: City) => {
      if (!ready) return;
      setSaved((prev) => {
        const next = prev.some((c) => c.name === city.name)
          ? prev.filter((c) => c.name !== city.name)
          : [city, ...prev].slice(0, MAX_SAVED_PLACES);
        if (email) AsyncStorage.setItem(savedPlacesKey(email), JSON.stringify(next.map((c) => c.name))).catch(() => {});
        return next;
      });
    },
    [email, ready],
  );

  const isSaved = useCallback((city: City) => saved.some((c) => c.name === city.name), [saved]);

  return { saved, toggle, isSaved };
}
