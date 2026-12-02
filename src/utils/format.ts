import type { CurrencyCode, Flock, GrowthLog } from '../types';

export function formatCurrency(value: number, currency: CurrencyCode = 'MT'): string {
  const formatted = new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
  return `${formatted} ${currency}`;
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value || 0);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getFlockAgeDays(flock: Flock): number {
  const end = flock.closedDate ? new Date(flock.closedDate) : new Date();
  const start = new Date(flock.entryDate);
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
}

// Standard broiler target weight curve (grams) by day of life (Cobb/Ross average)
export const STANDARD_WEIGHT_CURVE: Array<{ day: number; weight: number }> = [
  { day: 1, weight: 42 },
  { day: 7, weight: 185 },
  { day: 14, weight: 465 },
  { day: 21, weight: 925 },
  { day: 28, weight: 1480 },
  { day: 35, weight: 2050 },
  { day: 38, weight: 2280 },
  { day: 42, weight: 2650 },
];

export function computeFlockMetrics(flock: Flock, logs: GrowthLog[]) {
  const flockLogs = logs
    .filter((l) => l.flockId === flock.id)
    .sort((a, b) => a.dayOfLife - b.dayOfLife);

  const totalMortality = flockLogs.reduce((s, l) => s + l.mortality, 0);
  const mortalityPct = flock.initialCount > 0 ? (totalMortality / flock.initialCount) * 100 : 0;
  const feedA1Kg = flockLogs.filter((l) => l.feedType === 'A1').reduce((s, l) => s + l.feedKg, 0);
  const feedA2Kg = flockLogs.filter((l) => l.feedType === 'A2').reduce((s, l) => s + l.feedKg, 0);
  const totalFeedKg = feedA1Kg + feedA2Kg;

  const weightLogs = flockLogs.filter((l) => l.avgWeightGrams > 0);
  const latestWeightGrams =
    weightLogs.length > 0 ? weightLogs[weightLogs.length - 1].avgWeightGrams : 42;

  const liveBirdsForBiomass = flock.currentCount > 0 ? flock.currentCount : flock.initialCount - totalMortality;
  const totalBiomassKg = (liveBirdsForBiomass * latestWeightGrams) / 1000;
  const fcr = totalBiomassKg > 0 && totalFeedKg > 0 ? totalFeedKg / totalBiomassKg : 0;

  return {
    flockLogs,
    totalMortality,
    mortalityPct,
    feedA1Kg,
    feedA2Kg,
    totalFeedKg,
    latestWeightGrams,
    fcr,
  };
}
