export const price = (v?: number) => (v === undefined ? "—" : v.toFixed(2));
export const text = (v?: string | number) => (v === undefined || v === "" ? "—" : String(v));
