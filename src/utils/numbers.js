import { getCurrencyByLocale, getUserLocale } from "@/utils/locale";

export function formatNumber(
  value,
  {
    locale = getUserLocale(),
    style = "decimal", 
    currency = getCurrencyByLocale(locale),
    minimumFractionDigits = 0,
    maximumFractionDigits = 0,
  } = {}
) {
  if (value == null || isNaN(Number(value))) return "--";

  const formatter = new Intl.NumberFormat(locale, {
    style,
    currency: style === "currency" ? currency : undefined,
    minimumFractionDigits,
    maximumFractionDigits,
  });

  return formatter.format(value);
}
