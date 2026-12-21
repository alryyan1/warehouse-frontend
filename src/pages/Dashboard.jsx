import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Avatar from "@mui/material/Avatar";
import Skeleton from "@mui/material/Skeleton";
import InventoryIcon from "@mui/icons-material/Inventory2Outlined";
import StoreIcon from "@mui/icons-material/StorefrontOutlined";
import EventBusyIcon from "@mui/icons-material/EventBusyOutlined";
import AssignmentIcon from "@mui/icons-material/AssignmentOutlined";
import client from "../api/client";
import ResponsiveTable from "../components/ResponsiveTable";
import { MovementsTrendChart, TopItemsChart, StockValueChart } from "../components/DashboardCharts";
import { formatDate } from "../utils/format";

function StatCard({ title, value, icon, color, loading }) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Avatar sx={{ bgcolor: `${color}.light`, color: `${color}.dark`, width: 48, height: 48 }}>
          {icon}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">
            {title}
          </Typography>
          {loading ? (
            <Skeleton variant="text" width={40} height={32} />
          ) : (
            <Typography variant="h5" fontWeight={700}>
              {value}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [itemsCount, setItemsCount] = useState(0);
  const [warehousesCount, setWarehousesCount] = useState(0);
  const [expiringBatches, setExpiringBatches] = useState([]);
  const [pendingRequisitions, setPendingRequisitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [movementsTrend, setMovementsTrend] = useState([]);
  const [topItems, setTopItems] = useState([]);
  const [stockValueByWarehouse, setStockValueByWarehouse] = useState([]);

  useEffect(() => {
    Promise.all([
      client.get("/items"),
      client.get("/warehouses"),
      client.get("/stock-batches", { params: { expiring_within_days: 30 } }),
      client.get("/requisitions", { params: { status: "pending" } }),
    ])
      .then(([itemsRes, warehousesRes, batchesRes, requisitionsRes]) => {
        const items = itemsRes.data.data ?? itemsRes.data;
        const warehouses = warehousesRes.data.data ?? warehousesRes.data;
        const batches = batchesRes.data.data ?? batchesRes.data;
        const requisitions = requisitionsRes.data.data ?? requisitionsRes.data;
        setItemsCount(items.length);
        setWarehousesCount(warehouses.length);
        setExpiringBatches(batches);
        setPendingRequisitions(requisitions);
      })
      .finally(() => setLoading(false));

    client
      .get("/dashboard/stats")
      .then(({ data }) => {
        setMovementsTrend(data.movements_trend);
        setTopItems(data.top_items);
        setStockValueByWarehouse(data.stock_value_by_warehouse);
      })
      .finally(() => setChartsLoading(false));
  }, []);

  const expiryColumns = [
    { title: "الصنف", dataIndex: ["item", "name"] },
    { title: "المخزن", dataIndex: ["warehouse", "name"] },
    { title: "رقم الدفعة", dataIndex: "batch_number", render: (v) => v || "—" },
    {
      title: "تاريخ الصلاحية",
      dataIndex: "expiry_date",
      render: (v) => formatDate(v),
    },
    { title: "الكمية", dataIndex: "quantity" },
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
          value={itemsCount}
          icon={<InventoryIcon />}
          color="primary"
          loading={loading}
        />
        <StatCard
          title="عدد المخازن"
          value={warehousesCount}
          icon={<StoreIcon />}
          color="secondary"
          loading={loading}
        />
        <StatCard
          title="دفعات قريبة من الصلاحية"
          value={expiringBatches.length}
          icon={<EventBusyIcon />}
          color={expiringBatches.length ? "error" : "success"}
          loading={loading}
        />
        <StatCard
          title="طلبات قيد الانتظار"
          value={pendingRequisitions.length}
          icon={<AssignmentIcon />}
          color={pendingRequisitions.length ? "warning" : "success"}
          loading={loading}
        />
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" },
          gap: 2,
          mb: 3,
        }}
      >
        <MovementsTrendChart data={movementsTrend} loading={chartsLoading} />
        <TopItemsChart data={topItems} loading={chartsLoading} />
      </Box>

      <Box sx={{ mb: 3 }}>
        <StockValueChart data={stockValueByWarehouse} loading={chartsLoading} />
      </Box>

      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
        دفعات قريبة من انتهاء الصلاحية (خلال 30 يومًا)
      </Typography>
      <ResponsiveTable
        rowKey="id"
        dataSource={expiringBatches}
        columns={expiryColumns}
        pagination={false}
        loading={loading}
      />
    </Box>
  );
}
