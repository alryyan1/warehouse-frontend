import { useCallback, useEffect, useState } from "react";
import client from "../api/client";

export const PAGE_SIZE = 20;

/**
 * Loads one page at a time from a Laravel paginated endpoint.
 * `filters` are sent as query params (empty values are dropped); changing them goes back to page 1.
 * Changing `refreshKey` (or calling `reload()`) re-fetches the current page.
 */
export default function usePaginatedList(url, filters = {}, refreshKey = 0) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== "" && v !== null && v !== undefined)
  );
  const filtersKey = JSON.stringify(params);

  // The page is remembered together with the filters it belongs to, so new filters start at page 0.
  const [pageState, setPageState] = useState({ key: filtersKey, page: 0 });
  const page = pageState.key === filtersKey ? pageState.page : 0;
  const setPage = useCallback((p) => setPageState({ key: filtersKey, page: p }), [filtersKey]);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    client
      .get(url, { params: { ...JSON.parse(filtersKey), page: page + 1, per_page: PAGE_SIZE } })
      .then(({ data }) => {
        if (cancelled) return;
        const list = data.data ?? data;
        setRows(list);
        setTotal(data.total ?? list.length);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [url, filtersKey, page, refreshKey, reloadTick]);

  return {
    rows,
    loading,
    reload,
    pagination: { page, total, rowsPerPage: PAGE_SIZE, onPageChange: setPage },
  };
}
