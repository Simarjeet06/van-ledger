// PB10AB1234 → "PB 10 AB 1234" for display. Plates that don't follow the usual
// pattern are shown as stored.
export function formatPlate(reg: string): string {
  const m = reg.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/);
  return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(" ") : reg;
}
