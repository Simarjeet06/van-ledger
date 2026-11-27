// Indian mobile numbers are stored as 10 digits, e.g. "9876543210".
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

// Supabase logs users in by email or phone. Phone login needs a paid SMS
// provider, so each phone number maps to an internal email that is never shown
// to anyone and never receives mail.
export function phoneToAuthEmail(phone: string): string {
  return `${phone}@users.vanledger.app`;
}
