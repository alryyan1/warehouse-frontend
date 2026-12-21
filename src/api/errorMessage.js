export default function errorMessage(err, fallback = "حدث خطأ") {
  const errors = err.response?.data?.errors;
  if (errors) {
    const first = Object.values(errors)[0];
    if (Array.isArray(first) && first.length) return first[0];
  }
  return err.response?.data?.message || fallback;
}
