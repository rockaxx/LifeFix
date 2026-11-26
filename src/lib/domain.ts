export type Repeat = "none" | "weekly" | "monthly" | "yearly";

export type Calculation = "percentage" | "discount" | "vat" | "fuel" | "loan" | "split" | "salary" | "tax" | "unit" | "total";

export function compute(kind: Calculation, values: number[]): number | null {
  const required = kind === "loan" || kind === "fuel" ? 3 : 2;
  if (values.length < required || values.some((value) => !Number.isFinite(value) || value < 0)) return null;
  const [amount, second, third = 0] = values;
  const rate = second / 100;
  let result: number;
  switch (kind) {
    case "percentage":
    case "tax": result = amount * rate; break;
    case "discount": result = second <= 100 ? amount * (1 - rate) : NaN; break;
    case "vat": result = amount * (1 + rate); break;
    case "fuel": result = amount / 100 * second * third; break;
    case "loan": {
      const monthly = rate / 12;
      result = third > 0 && Number.isInteger(third)
        ? monthly === 0 ? amount / third : amount * monthly / -Math.expm1(-third * Math.log1p(monthly))
        : NaN;
      break;
    }
    case "split": result = Number.isInteger(second) && second > 0 ? amount / second : NaN; break;
    case "salary": result = second <= 100 ? amount * (1 - rate) : NaN; break;
    case "unit":
    case "total": result = amount * second; break;
  }
  return Number.isFinite(result) ? result : null;
}

export function localDate(value = new Date()) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01") return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value);
}

export function nextOccurrence(value: string, repeat: Repeat, anchorDay?: number): string | null {
  if (repeat === "none" || !validDate(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (repeat === "weekly") {
    date.setUTCDate(date.getUTCDate() + 7);
  } else {
    const day = anchorDay ?? date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + (repeat === "yearly" ? 12 : 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, last));
  }
  return date.toISOString().slice(0, 10);
}

export function daysBetween(start: string, end: string) {
  if (!validDate(start) || !validDate(end)) return null;
  return (Date.parse(end) - Date.parse(start)) / 86_400_000;
}

export function validBarcode(value: string) {
  if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(value)) return false;
  const digits = Array.from(value, Number);
  const checksum = digits.slice(0, -1).reverse().reduce((sum, digit, index) => sum + digit * (index % 2 === 0 ? 3 : 1), 0);
  return (checksum + digits[digits.length - 1]) % 10 === 0;
}
