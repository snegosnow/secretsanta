/** Форматирует сумму в сумах с разделителями разрядов: 150000 → "150 000 сум". */
export function formatUzs(amount: number): string {
  return `${new Intl.NumberFormat("ru-RU").format(Math.round(amount))} сум`;
}

export function parseUzsInput(value: string): number {
  const digits = value.replace(/[^\d]/g, "");
  return digits ? Number.parseInt(digits, 10) : 0;
}
