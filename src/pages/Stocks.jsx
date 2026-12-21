import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Avatar from "@mui/material/Avatar";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Inventory2Icon from "@mui/icons-material/Inventory2Outlined";
import NumbersIcon from "@mui/icons-material/NumbersOutlined";
import PaidIcon from "@mui/icons-material/PaidOutlined";
import StoreIcon from "@mui/icons-material/StorefrontOutlined";
import client from "../api/client";
import ResponsiveTable from "../components/ResponsiveTable";
import { formatMoney } from "../utils/format";

function StatCard({ title, value, icon, color }) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Avatar sx={{ bgcolor: `${color}.light`, color: `${color}.dark`, width: 44, height: 44 }}>
          {icon}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" noWrap>
            {title}
          </Typography>
          <Typography variant="h6" fontWeight={700} noWrap>
            {value}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function Stocks() {
  const [data, setData] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [warehouseId, setWarehouseId] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [search, setSearch] = useState("");

  async function loadWarehouses() {
    const { data } = await client.get("/warehouses");
    setWarehouses(data.data ?? data);
  }

  async function loadCategories() {
    const { data } = await client.get("/categories");
    setCategories(data.data ?? data);
  }

  async function loadStocks(warehouse_id) {
    setLoading(true);
    try {
      const { data } = await client.get("/stocks", {
        params: warehouse_id ? { warehouse_id } : {},
      });
      setData(data.data ?? data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWarehouses();
    loadCategories();
    loadStocks();
  }, []);

  function onWarehouseChange(e) {
    const value = e.target.value;
    setWarehouseId(value);
    loadStocks(value || undefined);
  }

  const filteredData = data.filter((s) => {
    if (categoryId !== "all" && String(s.item?.category_id ?? "") !== categoryId) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const haystack = `${s.item?.name ?? ""} ${s.item?.barcode ?? ""}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const stats = useMemo(() => {
    const itemIds = new Set();
    let totalQuantity = 0;
    let totalValue = 0;
    const warehouseIds = new Set();

    filteredData.forEach((s) => {
      if (s.item) itemIds.add(s.item.id);
      totalQuantity += s.quantity ?? 0;
      totalValue += (s.quantity ?? 0) * Number(s.item?.cost_price ?? 0);
      if (s.warehouse) warehouseIds.add(s.warehouse.id);
    });

    return {
      itemsCount: itemIds.size,
      totalQuantity,
      totalValue,
      warehousesCount: warehouseIds.size,
    };
  }, [filteredData]);

  const columns = [
    { title: "الصنف", dataIndex: ["item", "name"] },
    { title: "الباركود", dataIndex: ["item", "barcode"], render: (v) => v || "—" },
    { title: "الفئة", dataIndex: ["item", "category", "name"], render: (v) => v || "—" },
    { title: "المخزن", dataIndex: ["warehouse", "name"] },
    {
      title: "الكمية",
      dataIndex: "quantity",
      render: (v, record) => `${v ?? 0} ${record.item?.unit ?? ""}`,
    },
    {
      title: "قيمة المخزون",
      render: (_, record) => formatMoney((record.quantity ?? 0) * Number(record.item?.cost_price ?? 0)),
    },
  ];

  return (
    <Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gap: 2,
          mb: 3,
        }}
      >
        <StatCard
          title="عدد الأصناف"
          value={stats.itemsCount}
          icon={<Inventory2Icon />}
          color="primary"
        />
        <StatCard
          title="إجمالي الكمية"
          value={stats.totalQuantity}
          icon={<NumbersIcon />}
          color="secondary"
        />
        <StatCard
          title="قيمة المخزون"
          value={formatMoney(stats.totalValue)}
          icon={<PaidIcon />}
          color="success"
        />
        <StatCard
          title="عدد المخازن"
          value={stats.warehousesCount}
          icon={<StoreIcon />}
          color="info"
        />
      </Box>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ mb: 2 }}
        alignItems={{ xs: "stretch", sm: "center" }}
      >
        <TextField
          size="small"
          label="بحث"
          placeholder="ابحث بالاسم أو الباركود"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ flexGrow: 1, maxWidth: { sm: 280 } }}
        />
        <TextField
          select
          size="small"
          label="فلترة بالمخزن"
          value={warehouseId}
          onChange={onWarehouseChange}
          sx={{ minWidth: 180 }}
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
          size="small"
          label="فلترة بالفئة"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="all">كل الفئات</MenuItem>
          {categories.map((c) => (
            <MenuItem key={c.id} value={String(c.id)}>
              {c.name}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <ResponsiveTable rowKey="id" dataSource={filteredData} columns={columns} loading={loading} />
    </Box>
  );
}
