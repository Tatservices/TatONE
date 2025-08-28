import dayjs from "dayjs";

const fromExcelSerial = (n:number) =>
  dayjs("1899-12-30").add(n, "day"); // Excel base

export function toISO(value: unknown) {
  if (value == null || value === "") return null;
  if (typeof value === "number") return fromExcelSerial(value).toISOString();
  const s = String(value).trim().replace(/\//g,"-").replace(/\./g,"-");
  const tryFormats = ["YYYY-MM-DD","DD-MM-YYYY","MM-DD-YYYY","YYYY-M-D","D-M-YYYY"];
  const d = dayjs(s, tryFormats as any, true);
  if (!d.isValid()) throw new Error(`Bad date: ${value}`);
  return d.toISOString();
}