'use client';

import { create } from 'zustand';
import type { BotConfig, Trade, EngineStatus, PriceUpdate } from './types';

interface AppState {
  // Engine
  engineStatus: EngineStatus;
  setEngineStatus: (status: EngineStatus) => void;

  // Bots
  bots: BotConfig[];
  setBots: (bots: BotConfig[]) => void;
  updateBot: (id: string, updates: Partial<BotConfig>) => void;

  // Trades
  recentTrades: Trade[];
  addTrade: (trade: Trade) => void;
  setTrades: (trades: Trade[]) => void;

  // Prices
  prices: Record<string, number>;
  setPrice: (pair: string, price: number) => void;

  // Metrics
  equity: number;
  dailyPnl: number;
  drawdownPct: number;
  setMetrics: (metrics: { equity?: number; dailyPnl?: number; drawdownPct?: number }) => void;

  // Equity curve
  equityCurve: { timestamp: number; equity: number }[];
  addEquityPoint: (point: { timestamp: number; equity: number }) => void;
  setEquityCurve: (curve: { timestamp: number; equity: number }[]) => void;

  // UI
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  selectedPair: string;
  setSelectedPair: (pair: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Engine
  engineStatus: 'stopped',
  setEngineStatus: (status) => set({ engineStatus: status }),

  // Bots
  bots: [],
  setBots: (bots) => set({ bots }),
  updateBot: (id, updates) =>
    set((state) => ({
      bots: state.bots.map((b) => (b.id === id ? { ...b, ...updates } : b)),
    })),

  // Trades
  recentTrades: [],
  addTrade: (trade) =>
    set((state) => ({
      recentTrades: [trade, ...state.recentTrades].slice(0, 100),
    })),
  setTrades: (trades) => set({ recentTrades: trades }),

  // Prices
  prices: {},
  setPrice: (pair, price) =>
    set((state) => ({ prices: { ...state.prices, [pair]: price } })),

  // Metrics
  equity: 1000,
  dailyPnl: 0,
  drawdownPct: 0,
  setMetrics: (metrics) =>
    set((state) => ({
      equity: metrics.equity ?? state.equity,
      dailyPnl: metrics.dailyPnl ?? state.dailyPnl,
      drawdownPct: metrics.drawdownPct ?? state.drawdownPct,
    })),

  // Equity curve
  equityCurve: [],
  addEquityPoint: (point) =>
    set((state) => ({
      equityCurve: [...state.equityCurve, point].slice(-500),
    })),
  setEquityCurve: (curve) => set({ equityCurve: curve }),

  // UI
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  selectedPair: 'SOL-PERP',
  setSelectedPair: (pair) => set({ selectedPair: pair }),
}));
