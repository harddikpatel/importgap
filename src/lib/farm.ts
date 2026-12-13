// Profit for one FPO's own yield, cost and area. Runs in the browser; no imports, so the tests can load it directly.
export type FarmInput = { yieldQ: number; costPerAcre: number; acres: number; msp: number; importPrice: number | null };

export function farmProfit(f: FarmInput) {
  const ok = [f.yieldQ, f.costPerAcre, f.acres].every((v) => Number.isFinite(v) && v >= 0);
  if (!ok) return null;
  const perAcre = (price: number) => f.yieldQ * price - f.costPerAcre;
  const atMsp = perAcre(f.msp);
  const atImport = f.importPrice == null ? null : perAcre(f.importPrice);
  return {
    atMsp,
    atImport,
    totalAtMsp: atMsp * f.acres,
    totalAtImport: atImport == null ? null : atImport * f.acres,
  };
}
