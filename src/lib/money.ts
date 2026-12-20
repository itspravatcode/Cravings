// Money is whole paise everywhere (₹1 = 100) so sums are exact.

/** 125050 → "₹1,250.50", 10000000 → "₹1,00,000" (Indian digit grouping). */
export function formatRupees(paise: number): string {
  const rupees = String(Math.floor(paise / 100));
  const rest = paise % 100;
  const grouped = rupees.length <= 3 ? rupees
    : `${rupees.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${rupees.slice(-3)}`;
  return `₹${grouped}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}

/** "1,250.5" → 125050. Null when it isn't an amount. */
export function parseRupees(text: string): number | null {
  const m = /^(\d{1,7})(?:\.(\d{0,2}))?$/.exec(text.replace(/[,\s₹]/g, ''));
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null;
}

/** Equal parts that add up exactly; the first ones take the odd paise. */
export function splitEqually(total: number, people: number): number[] {
  const base = Math.floor(total / people);
  const extra = total - base * people;
  return Array.from({ length: people }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Opens any installed UPI app with the payment filled in. */
export function upiLink(p: { upiId: string; name: string; paise: number; note: string }): string {
  // The UPI ID is validated by the server, and some UPI apps don't decode an escaped "@".
  return `upi://pay?pa=${p.upiId}&pn=${encodeURIComponent(p.name)}&am=${(p.paise / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(p.note)}`;
}
