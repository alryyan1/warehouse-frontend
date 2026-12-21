import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import client from "../api/client";
import ResponsiveTable from "../components/ResponsiveTable";
import { formatDate } from "../utils/format";

const DAYS_OPTIONS = [
  { value: "", label: "الكل" },
  { value: 30, label: "خلال 30 يومًا" },
  { value: 60, label: "خلال 60 يومًا" },
  { value: 90, label: "خلال 90 يومًا" },
];

function expiryStatus(expiryDate) {
  if (!expiryDate) return { label: "بدون تاريخ صلاحية", color: "default" };
  const days = Math.ceil((new Date(expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
  if (days < 0) return { label: "منتهي الصلاحية", color: "error" };
  if (days <= 30) return { label: `باقي ${days} يوم`, color: "warning" };
  return { label: `باقي ${days} يوم`, color: "success" };
}

export default function Expiry() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [days, setDays] = useState("");

  useEffect(() => {
    client.get("/warehouses").then(({ data }) => setWarehouses(data.data ?? data));
  }, []);

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (warehouseId) params.warehouse_id = warehouseId;
      if (days) params.expiring_within_days = days;
      const { data } = await client.get("/stock-batches", { params });
      setData(data.data ?? data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warehouseId, days]);

  const columns = [
    { title: "الصنف", dataIndex: ["item", "name"] },
    { title: "المخزن", dataIndex: ["warehouse", "name"] },
    { title: "رقم الدفعة", dataIndex: "batch_number", render: (v) => v || "—" },
    {
      title: "تاريخ الصلاحية",
      dataIndex: "expiry_date",
      render: (v) => (v ? formatDate(v) : "—"),
    },
    { title: "الكمية المتبقية", dataIndex: "quantity" },
    {
      title: "الحالة",
      dataIndex: "expiry_date",
      render: (v) => {
        const status = expiryStatus(v);
        return <Chip size="small" color={status.color} label={status.label} />;
      },
    },
  ];

  return (
    <Box>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          select
          label="المخزن"
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">كل المخازن</MenuItem>
          {warehouses.map((w) => (
            <MenuItem key={w.id} value={w.id}>
              {w.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="الفترة"
          value={days}
          onChange={(e) => setDays(e.target.value)}
          sx={{ minWidth: 200 }}
        >
          {DAYS_OPTIONS.map((o) => (
            <MenuItem key={o.value} value={o.value}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <ResponsiveTable rowKey="id" dataSource={data} columns={columns} loading={loading} />
    </Box>
  );
}
