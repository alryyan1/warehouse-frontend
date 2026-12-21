import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Autocomplete from "@mui/material/Autocomplete";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import Fab from "@mui/material/Fab";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import AddIcon from "@mui/icons-material/Add";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useNotify } from "../components/NotificationProvider";
import ResponsiveTable from "../components/ResponsiveTable";
import { formatDateTime } from "../utils/format";

const emptyForm = {
  item_id: null,
  warehouse_id: "",
  from_warehouse_id: "",
  to_warehouse_id: "",
  quantity: 1,
  note: "",
  batch_number: "",
  expiry_date: "",
};

function MovementForm({ type, onDone }) {
  const notify = useNotify();
  const [items, setItems] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    client.get("/items").then(({ data }) => setItems(data.data ?? data));
    client.get("/warehouses").then(({ data }) => setWarehouses(data.data ?? data));
    setForm(emptyForm);
  }, [type]);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload =
        type === "transfer"
          ? {
              item_id: form.item_id,
              from_warehouse_id: form.from_warehouse_id,
              to_warehouse_id: form.to_warehouse_id,
              quantity: form.quantity,
              note: form.note,
            }
          : {
              item_id: form.item_id,
              warehouse_id: form.warehouse_id,
              quantity: form.quantity,
              note: form.note,
              ...(type === "in" ? { batch_number: form.batch_number, expiry_date: form.expiry_date } : {}),
            };

      await client.post(`/movements/${type}`, payload);
      notify.success("تمت العملية بنجاح");
      setForm(emptyForm);
      onDone();
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const selectedItem = items.find((i) => i.id === form.item_id) ?? null;

  return (
    <Box component="form" onSubmit={onSubmit}>
      <Stack spacing={2}>
        <Autocomplete
          options={items}
          getOptionLabel={(i) => i.name}
          value={selectedItem}
          onChange={(_, value) => setForm({ ...form, item_id: value?.id ?? null })}
          renderInput={(params) => <TextField {...params} label="الصنف" required />}
        />

        {type === "transfer" ? (
          <>
            <TextField
              select
              label="من مخزن"
              value={form.from_warehouse_id}
              onChange={(e) => setForm({ ...form, from_warehouse_id: e.target.value })}
              required
              fullWidth
            >
              {warehouses.map((w) => (
                <MenuItem key={w.id} value={w.id}>
                  {w.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="إلى مخزن"
              value={form.to_warehouse_id}
              onChange={(e) => setForm({ ...form, to_warehouse_id: e.target.value })}
              required
              fullWidth
            >
              {warehouses.map((w) => (
                <MenuItem key={w.id} value={w.id}>
                  {w.name}
                </MenuItem>
              ))}
            </TextField>
          </>
        ) : (
          <TextField
            select
            label="المخزن"
            value={form.warehouse_id}
            onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}
            required
            fullWidth
          >
            {warehouses.map((w) => (
              <MenuItem key={w.id} value={w.id}>
                {w.name}
              </MenuItem>
            ))}
          </TextField>
        )}

        <TextField
          label={`الكمية (${selectedItem?.unit || "وحدة التخزين"})`}
          type="number"
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
          required
          fullWidth
        />

        {type === "in" && (
          <Stack direction="row" spacing={2}>
            <TextField
              label="رقم الدفعة "
              value={form.batch_number}
              onChange={(e) => setForm({ ...form, batch_number: e.target.value })}
              fullWidth
            />
            <TextField
              label=" الصلاحية "
              type="date"
              value={form.expiry_date}
              onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Stack>
        )}

        <TextField
          label="ملاحظة"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          multiline
          rows={2}
          fullWidth
        />
        <Button type="submit" variant="contained" size="large" disabled={loading} fullWidth>
          تنفيذ
        </Button>
      </Stack>
    </Box>
  );
}

function MovementsHistory({ refreshKey }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get("/movements");
      setData(data.data ?? data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [refreshKey]);

  const typeLabel = { in: "دخول", out: "خروج", transfer: "تحويل" };
  const typeColor = { in: "success", out: "error", transfer: "info" };

  const columns = [
    { title: "التاريخ", dataIndex: "created_at", render: (v) => formatDateTime(v) },
    { title: "الصنف", dataIndex: ["item", "name"] },
    {
      title: "النوع",
      dataIndex: "type",
      render: (v) => <Chip size="small" color={typeColor[v]} label={typeLabel[v]} />,
    },
    { title: "المخزن", dataIndex: ["warehouse", "name"] },
    { title: "إلى مخزن", dataIndex: ["to_warehouse", "name"] },
    { title: "الكمية", dataIndex: "quantity" },
    { title: "بواسطة", dataIndex: ["user", "name"] },
    { title: "ملاحظة", dataIndex: "note" },
  ];

  return <ResponsiveTable rowKey="id" dataSource={data} columns={columns} loading={loading} />;
}

export default function Movements() {
  const [tab, setTab] = useState("in");
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const bump = () => setRefreshKey((k) => k + 1);

  function handleDone() {
    bump();
    setModalOpen(false);
  }

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
        سجل الحركات
      </Typography>
      <MovementsHistory refreshKey={refreshKey} />

      <Fab
        color="primary"
        onClick={() => setModalOpen(true)}
        aria-label="إضافة حركة"
        sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
      >
        <AddIcon />
      </Fab>

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>حركة مخزون جديدة</DialogTitle>
        <DialogContent>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
            <Tab value="in" label="دخول" />
            <Tab value="out" label="خروج" />
            <Tab value="transfer" label="تحويل بين مخازن" />
          </Tabs>

          <MovementForm key={tab} type={tab} onDone={handleDone} />
        </DialogContent>
      </Dialog>
    </Box>
  );
}
