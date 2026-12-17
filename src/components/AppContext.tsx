"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export interface DemoUser {
  id: number;
  name: string;
  email: string;
  role: "LULUSAN" | "SEKOLAH" | "GALANGAN" | "PELABUHAN" | "LSP_BKI" | "DISNAKER" | "ADMIN";
  institution_id: number;
  institution_name: string;
  institution_type: string;
  institution_verified: number;
  city: string;
  graduate_id: number | null;
}

export interface OfflineQueueItem {
  id: string;
  label: string;
  endpoint: string;
  method: "POST" | "PATCH";
  payload: Record<string, unknown>;
  createdAt: string;
}

interface AppContextValue {
  user: DemoUser | null;
  accounts: DemoUser[];
  loadingSession: boolean;
  switchRole: (userId: number) => Promise<void>;
  resetDemo: () => Promise<void>;
  refreshTick: number;
  triggerRefresh: () => void;
  isOffline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (v: boolean) => void;
  offlineQueue: OfflineQueueItem[];
  enqueueOffline: (item: Omit<OfflineQueueItem, "id" | "createdAt">) => void;
  syncOfflineQueue: () => Promise<{ synced: number; failed: number }>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const QUEUE_KEY = "maritimterampil_offline_queue_v1";
const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [accounts, setAccounts] = useState<DemoUser[]>([]);
  const [loadingSession, setLoadingSession] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [browserOffline, setBrowserOffline] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const triggerRefresh = useCallback(() => setRefreshTick((t) => t + 1), []);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/session", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setAccounts(data.accounts || []);
      }
    } catch {
      // Offline mode: keep cached session state
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    try {
      const saved = localStorage.getItem(QUEUE_KEY);
      if (saved) setOfflineQueue(JSON.parse(saved));
    } catch {}

    if (typeof window !== "undefined") {
      setBrowserOffline(!navigator.onLine);
      const onOnline = () => setBrowserOffline(false);
      const onOffline = () => setBrowserOffline(true);
      window.addEventListener("online", onOnline);
      window.addEventListener("offline", onOffline);

      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(() => {});
      }
      return () => {
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
      };
    }
  }, [loadSession]);

  const switchRole = async (userId: number) => {
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
      triggerRefresh();
      showToast(`Beralih peran aktif: ${data.user.role} — ${data.user.name}`);
    }
  };

  const resetDemo = async () => {
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
      setAccounts(data.accounts || []);
      setOfflineQueue([]);
      localStorage.removeItem(QUEUE_KEY);
      triggerRefresh();
      showToast("Data demo SQLite berhasil direset ke kondisi awal Surabaya–Gresik–Batam.");
    }
  };

  const enqueueOffline = (item: Omit<OfflineQueueItem, "id" | "createdAt">) => {
    const entry: OfflineQueueItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setOfflineQueue((prev) => {
      const next = [...prev, entry];
      localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
      return next;
    });
    showToast(`Tersimpan di Antrean Offline (${item.label}). Akan disinkronkan saat online.`);
  };

  const syncOfflineQueue = async () => {
    if (simulatedOffline || browserOffline) {
      showToast("Masih dalam mode Offline. Matikan mode Offline terlebih dahulu untuk sinkronisasi.");
      return { synced: 0, failed: offlineQueue.length };
    }
    let synced = 0;
    const remaining: OfflineQueueItem[] = [];
    for (const item of offlineQueue) {
      try {
        const res = await fetch(item.endpoint, {
          method: item.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...item.payload, from_offline_queue: true }),
        });
        if (res.ok) {
          synced++;
        } else {
          remaining.push(item);
        }
      } catch {
        remaining.push(item);
      }
    }
    setOfflineQueue(remaining);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    triggerRefresh();
    showToast(`Sinkronisasi selesai: ${synced} item terkirim ke SQLite, ${remaining.length} tersisa.`);
    return { synced, failed: remaining.length };
  };

  return (
    <AppContext.Provider
      value={{
        user,
        accounts,
        loadingSession,
        switchRole,
        resetDemo,
        refreshTick,
        triggerRefresh,
        isOffline: simulatedOffline || browserOffline,
        simulatedOffline,
        setSimulatedOffline,
        offlineQueue,
        enqueueOffline,
        syncOfflineQueue,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
