"use client";

import React, {
  createContext,
  useContext,
  useEffect,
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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [todayVisitors, setTodayVisitors] = useState<number>(128);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [board, setBoard] = useState<BoardType>("daily");
  const [category, setCategory] = useState<string>("all");

  const [listings, setListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState<boolean>(true);
  const [newlyPaidListingId, setNewlyPaidListingId] = useState<string | null>(
    null
  );

  const [paymentLogs, setPaymentLogs] = useState<UserPaymentLog[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);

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

    // Track daily visitor count per browser session
    const todayKey = `bidpulse_visitors_${new Date().toISOString().slice(0, 10)}`;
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
    setLoadingListings(true);
    try {
      const data = await fetchLeaderboard(board, category);
      setListings(data);
    } catch (err) {
      console.error("Failed to fetch leaderboard:", err);
      setListings([]);
    } finally {
      setLoadingListings(false);
    }
  }, [board, category]);

  useEffect(() => {
    refreshListings();
  }, [refreshListings]);

  const login = (name: string, email: string) => {
    const session = { name: name.trim(), email: email.trim().toLowerCase() };
    setUser(session);
    localStorage.setItem("bidpulse_user", JSON.stringify(session));
    setIsAuthModalOpen(false);
    setIsSubmitModalOpen(true);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("bidpulse_user");
  };

  const addPaymentLog = (log: UserPaymentLog) => {
    setPaymentLogs((prev) => {
      const updated = [log, ...prev];
      localStorage.setItem("bidpulse_payment_logs", JSON.stringify(updated));
      return updated;
    });
  };

  // Gate bidding behind login
  const openSubmitFlow = () => {
    if (!user) {
      setIsAuthModalOpen(true);
    } else {
      setIsSubmitModalOpen(true);
    }
  };

  return (
    <AppContext.Provider
      value={{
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