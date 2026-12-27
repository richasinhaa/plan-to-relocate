import { SUPPORTED_CURRENCIES } from "@/lib/tools/currency";

export const CURRENCY_COOKIE = "ptr_cur";
export const validCurrency = (c: string | undefined | null) => (c && (SUPPORTED_CURRENCIES as readonly string[]).includes(c) ? c : null);
