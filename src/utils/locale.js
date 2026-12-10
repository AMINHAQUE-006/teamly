export function getUserLocale() {
  if (typeof navigator === "undefined" || typeof window === "undefined")
    return "en-IN"; // fallback for SSR
  return (
    window.localStorage.getItem("settings.preference.language") ||
    navigator.language ||
    "en-IN"
  );
}

export function getUserLanguages() {
  if (typeof navigator === "undefined") return ["en-IN"];
  return navigator.languages || [navigator.language];
}

export function getCurrencyByLocale(locale = getUserLocale()) {
  // Very basic mapping. Expand as needed.
  const map = {
    "en-IN": "INR",
    "en-US": "USD",
    "en-GB": "GBP",
    "ja-JP": "JPY",
    "fr-FR": "EUR",
    "de-DE": "EUR",
  };

  return map[locale] || "INR"; // fallback currency
}
