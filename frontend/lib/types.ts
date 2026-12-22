export type Bias = "Bullish" | "Bearish" | "Neutral";
export type Direction = "BUY" | "SELL" | "WAIT";

export interface Market {
  price: number; prevClose: number; change: number; changePct: number;
  session: string; source: string; updatedAt: string; connected: boolean;
}
export interface TimeframeView {
  bias: Bias; trend: string; ema: string; structure: string; momentum: string;
  support: number; resistance: number; analysedAt: string;
}
export interface Signal {
  direction: Direction; entry: number; sl: number; tp1: number; tp2: number; tp3: number;
  rr: number; timeframe: string; confidence: number; createdAt: string; expiresAt: string;
  explanation: string; invalidation: string;
}
