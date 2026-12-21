export function formatMoney(value) {
  return Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-GB");
}

export function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-GB");
}
