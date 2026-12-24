"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  BoardType,
  Listing,
  UserPaymentLog,
  UserSession,
} from "@/types/bidpulse";
import { fetchLeaderboard } from "@/lib/api";

interface AppContextType {
  user: UserSession | null;
  login: (name: string, email: string) => void;
  logout: () => void;

  todayVisitors: number;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  board: BoardType;
  setBoard: (b: BoardType) => void;
  category: string;
  setCategory: (c: string) => void;

  listings: Listing[];
  loadingListings: boolean;
  listingsError: string | null;
  refreshListings: () => Promise<void>;

  newlyPaidListingId: string | null;
  setNewlyPaidListingId: (id: string | null) => void;

  paymentLogs: UserPaymentLog[];
  addPaymentLog: (log: UserPaymentLog) => void;

  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  isSubmitModalOpen: boolean;
  setIsSubmitModalOpen: (open: boolean) => void;
  openSubmitFlow: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function getLocalDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [todayVisitors, setTodayVisitors] = useState<number>(128);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [board, setBoard] = useState<BoardType>("daily");
  const [category, setCategory] = useState<string>("all");

  const [listings, setListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState<boolean>(true);
  const [listingsError, setListingsError] = useState<string | null>(null);
  const [newlyPaidListingId, setNewlyPaidListingId] = useState<string | null>(
    null
  );

  const [paymentLogs, setPaymentLogs] = useState<UserPaymentLog[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);

  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Restore session, visitor count, and SHA-256 card payment logs
  useEffect(() => {
    const savedUser = localStorage.getItem("bidpulse_user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {}
    }

    const savedLogs = localStorage.getItem("bidpulse_payment_logs");
    if (savedLogs) {
      try {
        setPaymentLogs(JSON.parse(savedLogs));
      } catch {}
    }

    // Track daily visitor count per browser session using local date
    const todayKey = `bidpulse_visitors_${getLocalDateKey()}`;
    const storedCount = Number(localStorage.getItem(todayKey) || "128");
    const visitedInSession = sessionStorage.getItem("bidpulse_session_counted");

    if (!visitedInSession) {
      const nextCount = storedCount + 1;
      localStorage.setItem(todayKey, String(nextCount));
      sessionStorage.setItem("bidpulse_session_counted", "1");
      setTodayVisitors(nextCount);
    } else {
      setTodayVisitors(storedCount);
    }
  }, []);

  const refreshListings = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const seq = ++requestSeqRef.current;
    setLoadingListings(true);
    setListingsError(null);

    try {
      const data = await fetchLeaderboard(board, category, controller.signal);
      if (seq !== requestSeqRef.current) return;
      setListings(data);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      const message =
        err instanceof Error ? err.message : "Failed to fetch leaderboard";
      console.error("Failed to fetch leaderboard:", err);
      setListingsError(message);
      setListings([]);
    } finally {
      if (seq === requestSeqRef.current) {
        setLoadingListings(false);
      }
    }
  }, [board, category]);

  useEffect(() => {
    refreshListings();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [refreshListings]);

  const login = useCallback((name: string, email: string) => {
    const session = { name: name.trim(), email: email.trim().toLowerCase() };
    setUser(session);
    localStorage.setItem("bidpulse_user", JSON.stringify(session));
    setIsAuthModalOpen(false);
    setIsSubmitModalOpen(true);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem("bidpulse_user");
  }, []);

  const addPaymentLog = useCallback((log: UserPaymentLog) => {
    setPaymentLogs((prev) => {
      const updated = [log, ...prev];
      localStorage.setItem("bidpulse_payment_logs", JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Gate bidding behind login
  const openSubmitFlow = useCallback(() => {
    if (!user) {
      setIsAuthModalOpen(true);
    } else {
      setIsSubmitModalOpen(true);
    }
  }, [user]);

  const value = useMemo<AppContextType>(
    () => ({
      user,
      login,
      logout,
      todayVisitors,
      searchQuery,
      setSearchQuery,
      board,
      setBoard,
      category,
      setCategory,
      listings,
      loadingListings,
      listingsError,
      refreshListings,
      newlyPaidListingId,
      setNewlyPaidListingId,
      paymentLogs,
      addPaymentLog,
      isAuthModalOpen,
      setIsAuthModalOpen,
      isSubmitModalOpen,
      setIsSubmitModalOpen,
      openSubmitFlow,
    }),
    [
      user,
      login,
      logout,
      todayVisitors,
      searchQuery,
      board,
      category,
      listings,
      loadingListings,
      listingsError,
      refreshListings,
      newlyPaidListingId,
      paymentLogs,
      addPaymentLog,
      isAuthModalOpen,
      isSubmitModalOpen,
      openSubmitFlow,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}