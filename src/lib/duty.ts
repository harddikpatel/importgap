// Import duty (%) at which profit per acre at the import price reaches zero.
// price: landed import price today, cif: world price before duty (both INR per quintal),
// profit: profit per acre at today's import price, y: yield (quintal per acre).
// null when growing already pays at 0% duty.
export function breakEvenDuty(cif: number, price: number, profit: number, y: number): number | null {
  const be = (price - profit / y) / cif - 1;
  return be <= 0 ? null : Math.ceil(be * 100);
}
