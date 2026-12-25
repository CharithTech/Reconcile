export type Invoice = {
  id: string;
  name: string;
  date: string;
  due: string;
  sum: number;
  note: string;
};
export type Payment = {
  ref: string;
  name: string;
  date: string;
  sum: number;
  note: string;
  image: string;
  id: string;
};
export type Book = { invoices: Invoice[]; payments: Payment[] };
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function demo(): Book {
  const invoices = [
    "Kaveri Coatings",
    "Meridian Textiles",
    "Orbit Ceramics",
    "Saffron Polymers",
    "Kaveri Coatings",
    "Delta Pigments",
    "Nilaya Papers",
    "Arka Resins",
  ].map((name, i) => ({
    name,
    id: "INV-" + (1048 - i),
    date: day(-18 - i * 4),
    due: day([12, 6, 2, -3, -5, -9, 1, -10][i]),
    sum: [32000, 58000, 24500, 41000, 48500, 36500, 20000, 18000][i] * 100,
    note: "",
  }));
  const payments = [1, -1, 4, 5, 7, 5].map((j, i) => ({
    name: invoices[j]?.name || "Vale Industries",
    id: invoices[j]?.id || "",
    date: day(-[0, 1, 2, 4, 12, 14][i]),
    sum: [12000, 7800, 18500, 5000, 18000, 10000][i] * 100,
    ref: "DEMO-" + (8026 - i),
    image: "",
    note: "Synthetic example",
  }));
  return { invoices, payments };
}
export function paise(s: string) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(s)) return 0;
  const [r, p = ""] = s.split(".");
  return Number(r) * 100 + Number(p.padEnd(2, "0"));
}
export const key = (s: string) => s.toLowerCase().replace(/\s/g, "");
export function rows(b: Book) {
  return b.invoices.map((i) => {
    const history = b.payments.filter((p) => p.id === i.id);
    const paid = history.reduce((a, p) => a + p.sum, 0),
      left = i.sum - paid;
    return {
      ...i,
      history,
      paid,
      left,
      late: left > 0 && i.due < day(),
      status: left === 0 ? "Paid" : paid ? "Partially paid" : "Unpaid",
    };
  });
}
export type Row = ReturnType<typeof rows>[number];
export function match(i: Row, p: Payment) {
  const words = (s: string): string[] =>
    s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const a = words(i.name),
    b = words(p.name);
  let score = 0;
  const reasons = [i.status];
  function add(n: number, s: string) {
    score += n;
    reasons.push(s);
  }
  if (a.length && a.join("") === b.join("")) add(60, "Customer name matches");
  else if (a.some((w) => w.length > 2 && b.includes(w)))
    add(25, "Shared name word");
  if (p.sum === i.left) add(35, "Exact balance");
  else if (p.sum && p.sum < i.left) add(10, "Fits as partial payment");
  if (p.date >= i.date)
    add(5, p.date <= i.due ? "Within invoice terms" : "After due date");
  else reasons.push("Predates invoice");
  if (i.history.some((h) => key(h.ref) === key(p.ref)))
    add(-100, "Reference already used");
  return { i, reasons, score };
}
