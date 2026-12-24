import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import LinearProgress from "@mui/material/LinearProgress";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/VisibilityOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../components/NotificationProvider";
import { useConfirm } from "../components/ConfirmProvider";
import ResponsiveTable from "../components/ResponsiveTable";
import ItemLinesEditor from "../components/ItemLinesEditor";
import usePaginatedList from "../hooks/usePaginatedList";
import { formatDate, formatDateTime, formatMoney } from "../utils/format";

const purchaseOrderStatuses = {
  draft: { label: "مسودة", color: "default" },
  approved: { label: "معتمد - بانتظار التوريد", color: "info" },
  partially_received: { label: "مستلم جزئيًا", color: "warning" },
  received: { label: "مستلم بالكامل", color: "success" },
  cancelled: { label: "ملغى", color: "error" },
};

const RECEIVABLE = ["approved", "partially_received"];

function StatusChip({ status }) {
  const s = purchaseOrderStatuses[status] ?? { label: status, color: "default" };
  return <Chip size="small" label={s.label} color={s.color} />;
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Create or edit a draft order. `source` prefills it from an approved purchase request. */
function OrderFormDialog({ open, order, source, onClose, onSaved }) {
  const notify = useNotify();
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({});
  const [lines, setLines] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    client.get("/suppliers").then(({ data }) => setSuppliers((data.data ?? data).filter((s) => s.is_active)));
    client.get("/warehouses").then(({ data }) => setWarehouses((data.data ?? data).filter((w) => w.is_active)));
    client.get("/items").then(({ data }) => setItems(data.data ?? data));

    if (order) {
      setForm({
        supplier_id: order.supplier_id,
        warehouse_id: order.warehouse_id,
        order_date: order.order_date?.slice(0, 10) ?? today(),
        expected_date: order.expected_date?.slice(0, 10) ?? "",
        note: order.note ?? "",
      });
      setLines(order.items.map((l) => ({ item_id: l.item_id, quantity: l.quantity, unit_cost: Number(l.unit_cost) })));
    } else {
      setForm({
        supplier_id: "",
        warehouse_id: source?.warehouse_id ?? "",
        order_date: today(),
        expected_date: source?.needed_by?.slice(0, 10) ?? "",
        note: "",
      });
      setLines(
        source
          ? source.items.map((l) => ({ item_id: l.item_id, quantity: l.quantity, unit_cost: Number(l.item?.cost_price) || "" }))
          : []
      );
    }
  }, [open, order, source]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      expected_date: form.expected_date || null,
      items: lines.map(({ item_id, quantity, unit_cost }) => ({ item_id, quantity, unit_cost })),
    };
    try {
      const { data } = order
        ? await client.put(`/purchase-orders/${order.id}`, payload)
        : await client.post("/purchase-orders", { ...payload, purchase_request_id: source?.id ?? null });
      notify.success(order ? "تم تعديل أمر الشراء" : `تم إنشاء أمر الشراء ${data.number}`);
      onSaved(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      slotProps={{ paper: { sx: { height: "90vh" } } }}
    >
      <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <DialogTitle>{order ? `تعديل أمر الشراء ${order.number}` : "أمر شراء جديد"}</DialogTitle>
        <Divider />

        <Box sx={{ flexGrow: 1, overflow: "hidden", display: "flex", flexDirection: { xs: "column", md: "row" } }}>
          <Box sx={{ width: { xs: "100%", md: 320 }, flexShrink: 0, p: 3, overflowY: "auto" }}>
            <Stack spacing={2}>
              {source && <Alert severity="info">من طلب الشراء {source.number} — راجع الكميات وأدخل الأسعار والمورد.</Alert>}
              <TextField
                select
                label="المورد"
                value={form.supplier_id ?? ""}
                onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                required
                fullWidth
              >
                {suppliers.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="المخزن المستلم"
                value={form.warehouse_id ?? ""}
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
              <TextField
                label="تاريخ الأمر"
                type="date"
                value={form.order_date ?? ""}
                onChange={(e) => setForm({ ...form, order_date: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
                required
                fullWidth
              />
              <TextField
                label="تاريخ التوريد المتوقع (اختياري)"
                type="date"
                value={form.expected_date ?? ""}
                onChange={(e) => setForm({ ...form, expected_date: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
              />
              <TextField
                label="ملاحظة (اختياري)"
                value={form.note ?? ""}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                multiline
                minRows={3}
                fullWidth
              />
            </Stack>
          </Box>

          <Divider orientation="vertical" flexItem />

          <Box sx={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 3, pt: 2, pb: 1, flexShrink: 0 }}>
              <Typography fontWeight={700}>الأصناف</Typography>
              <Chip size="small" label={`${lines.filter((l) => l.item_id).length} صنف`} />
            </Stack>
            <Box sx={{ flexGrow: 1, overflowY: "auto", px: 3, pb: 2 }}>
              <ItemLinesEditor items={items} lines={lines} onChange={setLines} withCost />
            </Box>
          </Box>
        </Box>

        <Divider />
        <DialogActions>
          <Button onClick={onClose}>إلغاء</Button>
          <Button type="submit" variant="contained" disabled={saving || lines.length === 0}>
            حفظ كمسودة
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function OrderDetails({ order, onClose, onChanged, onEdit }) {
  const { can } = useAuth();
  const notify = useNotify();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (!order) return null;

  const canEdit = order.status === "draft" && can("purchase_orders.create");
  const canApprove = order.status === "draft" && can("purchase_orders.approve");
  const canCancel = !["received", "cancelled"].includes(order.status) && can("purchase_orders.create");
  const canReceive = RECEIVABLE.includes(order.status) && can("purchases.create");
  const ordered = order.items.reduce((s, l) => s + l.quantity, 0);
  const received = order.items.reduce((s, l) => s + l.received_quantity, 0);

  async function act(action, successMessage) {
    setBusy(true);
    try {
      const { data } = await client.post(`/purchase-orders/${order.id}/${action}`);
      notify.success(successMessage);
      onChanged(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    const ok = await confirm({
      title: "إلغاء أمر الشراء؟",
      description: received
        ? "ما تم استلامه يبقى في المخزون، ولن يُستلم الباقي."
        : "لن يُستلم أي شيء من هذا الأمر.",
    });
    if (ok) act("cancel", "تم إلغاء أمر الشراء");
  }

  async function handleReceive() {
    setBusy(true);
    try {
      const { data } = await client.post(`/purchase-orders/${order.id}/receive`);
      navigate(`/purchases?open=${data.id}`);
    } catch (err) {
      notify.error(errorMessage(err));
      setBusy(false);
    }
  }

  const lineColumns = [
    { title: "الصنف", dataIndex: ["item", "name"] },
    { title: "المطلوب", dataIndex: "quantity" },
    { title: "المستلم", dataIndex: "received_quantity" },
    { title: "المتبقي", dataIndex: "remaining_quantity" },
    { title: "سعر الوحدة", dataIndex: "unit_cost", render: (v) => formatMoney(v) },
    { title: "الإجمالي", dataIndex: "subtotal", render: (v) => formatMoney(v) },
  ];

  const receiptStatus = { draft: "غير مؤكد", confirmed: "مؤكد" };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        <Stack direction="row" spacing={1} alignItems="center">
          <span>أمر الشراء {order.number}</span>
          <StatusChip status={order.status} />
        </Stack>
      </DialogTitle>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={3}>
          <Stack spacing={0.5} sx={{ flex: 1 }}>
            <Typography variant="body2">
              المورد: {order.supplier?.name} — المخزن: {order.warehouse?.name}
            </Typography>
            <Typography variant="body2">
              تاريخ الأمر: {formatDate(order.order_date)}
              {order.expected_date ? ` — التوريد المتوقع: ${formatDate(order.expected_date)}` : ""}
            </Typography>
            <Typography variant="body2">
              أنشأه: {order.created_by_user?.name}
              {order.approved_by_user ? ` — اعتمده: ${order.approved_by_user.name} (${formatDateTime(order.approved_at)})` : ""}
            </Typography>
            {order.purchase_request && <Typography variant="body2">من طلب الشراء: {order.purchase_request.number}</Typography>}
            {order.note && <Typography variant="body2">ملاحظة: {order.note}</Typography>}

            {order.status !== "draft" && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" sx={{ mb: 0.5 }}>
                  الاستلام: {received} من {ordered}
                </Typography>
                <LinearProgress variant="determinate" value={ordered ? (received / ordered) * 100 : 0} />
              </Box>
            )}
          </Stack>

          <Divider orientation="vertical" flexItem sx={{ display: { xs: "none", sm: "block" } }} />

          <Stack spacing={1} sx={{ flex: 1 }}>
            <Typography fontWeight={700}>الإجمالي: {formatMoney(order.total_amount)}</Typography>

            {order.receipts?.length > 0 && (
              <>
                <Typography fontWeight={700} sx={{ mt: 1 }}>
                  الاستلامات
                </Typography>
                <Stack spacing={0.5}>
                  {order.receipts.map((r) => (
                    <Stack key={r.id} direction="row" spacing={1} alignItems="center" sx={{ flexWrap: "wrap" }}>
                      <Button size="small" onClick={() => navigate(`/purchases?open=${r.id}`)}>
                        {r.invoice_number ? `فاتورة ${r.invoice_number}` : `استلام رقم ${r.id}`}
                      </Button>
                      <Typography variant="body2">
                        {formatDate(r.purchase_date)} — {formatMoney(r.total_amount)}
                      </Typography>
                      <Chip size="small" label={receiptStatus[r.status] ?? r.status} color={r.status === "draft" ? "warning" : "success"} />
                    </Stack>
                  ))}
                </Stack>
              </>
            )}
          </Stack>
        </Stack>
      </Box>
      <Divider />
      <DialogContent>
        <ResponsiveTable rowKey="id" dataSource={order.items} columns={lineColumns} pagination={false} />
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
        <Button onClick={onClose}>إغلاق</Button>
        {canCancel && (
          <Button color="error" disabled={busy} onClick={handleCancel}>
            إلغاء الأمر
          </Button>
        )}
        {canEdit && (
          <Button disabled={busy} onClick={() => onEdit(order)}>
            تعديل
          </Button>
        )}
        {canApprove && (
          <Button variant="contained" disabled={busy} onClick={() => act("approve", "تم اعتماد أمر الشراء")}>
            اعتماد
          </Button>
        )}
        {canReceive && (
          <Button variant="contained" color="success" disabled={busy} onClick={handleReceive}>
            استلام البضاعة
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

export default function PurchaseOrders() {
  const { can } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({ status: "" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState({ open: false, order: null, source: null });
  const [viewing, setViewing] = useState(null);
  const { rows, loading, pagination } = usePaginatedList("/purchase-orders", filters, refreshKey);
  const refresh = () => setRefreshKey((k) => k + 1);

  // Opened from an approved purchase request: start a new order prefilled from it.
  const fromRequest = searchParams.get("from_request");
  useEffect(() => {
    if (!fromRequest) return;
    client.get(`/purchase-requests/${fromRequest}`).then(({ data }) => {
      setForm({ open: true, order: null, source: data });
      setSearchParams({}, { replace: true });
    });
  }, [fromRequest, setSearchParams]);

  const columns = [
    { title: "الرقم", dataIndex: "number" },
    { title: "التاريخ", dataIndex: "order_date", render: (v) => formatDate(v) },
    { title: "المورد", dataIndex: ["supplier", "name"] },
    { title: "المخزن", dataIndex: ["warehouse", "name"] },
    { title: "الإجمالي", dataIndex: "total_amount", render: (v) => formatMoney(v) },
    { title: "التوريد المتوقع", dataIndex: "expected_date", render: (v) => (v ? formatDate(v) : "—") },
    { title: "الحالة", dataIndex: "status", render: (v) => <StatusChip status={v} /> },
    {
      title: "إجراءات",
      render: (_, record) => (
        <IconButton size="small" onClick={() => setViewing(record)} aria-label={`عرض ${record.number}`}>
          <VisibilityIcon fontSize="small" />
        </IconButton>
      ),
    },
  ];

  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <TextField
          select
          label="الحالة"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          sx={{ minWidth: 220 }}
        >
          <MenuItem value="">الكل</MenuItem>
          {Object.entries(purchaseOrderStatuses).map(([value, s]) => (
            <MenuItem key={value} value={value}>
              {s.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <ResponsiveTable rowKey="id" dataSource={rows} columns={columns} loading={loading} serverPagination={pagination} />

      {can("purchase_orders.create") && (
        <Fab
          color="primary"
          onClick={() => setForm({ open: true, order: null, source: null })}
          aria-label="أمر شراء جديد"
          sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
        >
          <AddIcon />
        </Fab>
      )}

      <OrderFormDialog
        open={form.open}
        order={form.order}
        source={form.source}
        onClose={() => setForm({ open: false, order: null, source: null })}
        onSaved={(saved) => {
          setForm({ open: false, order: null, source: null });
          setViewing(saved);
          refresh();
        }}
      />
      <OrderDetails
        order={viewing}
        onClose={() => setViewing(null)}
        onChanged={(updated) => {
          setViewing(updated);
          refresh();
        }}
        onEdit={(order) => {
          setViewing(null);
          setForm({ open: true, order, source: null });
        }}
      />
    </Box>
  );
}
