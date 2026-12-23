import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Autocomplete from "@mui/material/Autocomplete";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Fab from "@mui/material/Fab";
import Paper from "@mui/material/Paper";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import PlaylistAddIcon from "@mui/icons-material/PlaylistAddOutlined";
import VisibilityIcon from "@mui/icons-material/VisibilityOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import EditIcon from "@mui/icons-material/EditOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircleOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useNotify } from "../components/NotificationProvider";
import ResponsiveTable from "../components/ResponsiveTable";
import usePaginatedList from "../hooks/usePaginatedList";
import { formatDate, formatMoney } from "../utils/format";

function today() {
  return new Date().toISOString().slice(0, 10);
}

const emptyLine = { item_id: null, quantity: 1, unit_cost: 0, batch_number: "", expiry_date: "" };
const emptyForm = {
  supplier_id: null,
  warehouse_id: "",
  invoice_number: "",
  purchase_date: today(),
  note: "",
};

function buildPurchaseItemColumns(onDelete, onEdit) {
  const columns = [
    { title: "الصنف", dataIndex: ["item", "name"] },
    { title: "الكمية", dataIndex: "quantity" },
    { title: "سعر الوحدة", dataIndex: "unit_cost", render: (v) => formatMoney(v) },
    { title: "الإجمالي الفرعي", dataIndex: "subtotal", render: (v) => formatMoney(v) },
    { title: "رقم الدفعة", dataIndex: "batch_number" },
    {
      title: "الصلاحية",
      dataIndex: "expiry_date",
      render: (v) => (v ? formatDate(v) : ""),
    },
  ];

  if (onDelete) {
    columns.push({
      title: "إجراءات",
      render: (_, record) => (
        <Stack direction="row" spacing={0.5}>
          {onEdit && (
            <IconButton size="small" onClick={() => onEdit(record)} aria-label={`تعديل ${record.item?.name ?? "الصنف"}`}>
              <EditIcon fontSize="small" />
            </IconButton>
          )}
          <IconButton size="small" color="error" onClick={() => onDelete(record)} aria-label="حذف الصنف">
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Stack>
      ),
    });
  }

  return columns;
}

const purchaseItemColumns = buildPurchaseItemColumns();

function PurchaseStatusChip({ status }) {
  return status === "confirmed" ? (
    <Chip label="مؤكدة" color="success" size="small" />
  ) : (
    <Chip label="مسودة" color="warning" size="small" />
  );
}

// Step 1: just the invoice header (supplier, warehouse, date...). Saved to the DB
// immediately with no items, so the user can start adding items right away or come
// back and add them later — see PurchaseItemsEditor.
function PurchaseHeaderForm({ onCreated }) {
  const notify = useNotify();
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    client.get("/suppliers").then(({ data }) => setSuppliers(data.data ?? data));
    client.get("/warehouses").then(({ data }) => setWarehouses(data.data ?? data));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const { data } = await client.post("/purchases", form);
      notify.success("تم إنشاء الفاتورة، يمكنك الآن إضافة الأصناف");
      setForm(emptyForm);
      onCreated(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const selectedSupplier = suppliers.find((s) => s.id === form.supplier_id) ?? null;

  return (
    <Box component="form" onSubmit={onSubmit}>
      <Stack spacing={2} sx={{ mt: 1 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Autocomplete
            options={suppliers.filter((s) => s.is_active)}
            getOptionLabel={(s) => s.name}
            value={selectedSupplier}
            onChange={(_, value) => setForm({ ...form, supplier_id: value?.id ?? null })}
            renderInput={(params) => <TextField {...params} label="المورد" required />}
            sx={{ flex: 1 }}
          />
          <TextField
            select
            label="المخزن"
            value={form.warehouse_id}
            onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}
            required
            sx={{ flex: 1 }}
          >
            {warehouses
              .filter((w) => w.is_active)
              .map((w) => (
                <MenuItem key={w.id} value={w.id}>
                  {w.name}
                </MenuItem>
              ))}
          </TextField>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField
            label="رقم الفاتورة"
            value={form.invoice_number}
            onChange={(e) => setForm({ ...form, invoice_number: e.target.value })}
            sx={{ flex: 1 }}
          />
          <TextField
            label="تاريخ الفاتورة"
            type="date"
            value={form.purchase_date}
            onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
            required
            sx={{ flex: 1 }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>

        <TextField
          label="ملاحظة"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          multiline
          rows={2}
          fullWidth
        />

        <Button type="submit" variant="contained" size="large" disabled={saving} sx={{ alignSelf: "flex-start" }}>
          إنشاء الفاتورة ومتابعة إضافة الأصناف
        </Button>
      </Stack>
    </Box>
  );
}

// Step 2: add items to an already-created purchase one at a time. Each item is
// posted and persisted immediately (not batched in memory), so a user adding 100+
// items — possibly across separate visits — never risks losing unsaved work.
function PurchaseItemsEditor({ purchase, onChange, onDone }) {
  const notify = useNotify();
  const [items, setItems] = useState([]);
  const [line, setLine] = useState({ ...emptyLine });
  const [purchaseQty, setPurchaseQty] = useState("");
  const [purchaseCost, setPurchaseCost] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingLine, setEditingLine] = useState(null);
  const navigate = useNavigate();
  const isDraft = purchase.status !== "confirmed";
  // A receipt against a purchase order: its lines come from the order (quantities, batch and expiry are edited).
  const isReceipt = !!purchase.purchase_order_id;

  useEffect(() => {
    client.get("/items").then(({ data }) => setItems(data.data ?? data));
  }, []);

  const selectedItem = items.find((i) => i.id === line.item_id) ?? null;
  const factor = selectedItem?.units_per_purchase_unit || 1;

  function selectItem(value) {
    setLine({ ...line, item_id: value?.id ?? null });
    setPurchaseQty("");
    setPurchaseCost("");
  }

  function onPurchaseQtyChange(value) {
    setPurchaseQty(value);
    setLine({ ...line, quantity: Number(value) * factor });
  }

  function onPurchaseCostChange(value) {
    setPurchaseCost(value);
    setLine({ ...line, unit_cost: factor > 0 ? Number(value) / factor : Number(value) });
  }

  async function onAdd(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const { data } = await client.post(`/purchases/${purchase.id}/items`, line);
      notify.success("تمت إضافة الصنف");
      setLine({ ...emptyLine });
      setPurchaseQty("");
      setPurchaseCost("");
      onChange(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function onDeleteItem(item) {
    try {
      const { data } = await client.delete(`/purchases/${purchase.id}/items/${item.id}`);
      notify.success("تم حذف الصنف");
      onChange(data);
    } catch (err) {
      notify.error(errorMessage(err));
    }
  }

  async function onSaveLine(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await client.put(`/purchases/${purchase.id}/items/${editingLine.id}`, {
        item_id: editingLine.item_id,
        quantity: editingLine.quantity,
        unit_cost: editingLine.unit_cost,
        batch_number: editingLine.batch_number || null,
        expiry_date: editingLine.expiry_date || null,
      });
      notify.success("تم تعديل الصنف");
      setEditingLine(null);
      onChange(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function onConfirm() {
    setConfirming(true);
    try {
      const { data } = await client.post(`/purchases/${purchase.id}/confirm`);
      notify.success("تم تأكيد الفاتورة وتحديث المخزون");
      setConfirmOpen(false);
      onChange(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setConfirming(false);
    }
  }

  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={onDone} sx={{ mb: 2 }}>
        العودة لقائمة المشتريات
      </Button>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
        <Typography variant="subtitle1" fontWeight={700}>
          فاتورة {purchase.invoice_number ? `#${purchase.invoice_number}` : `رقم ${purchase.id}`}
        </Typography>
        <PurchaseStatusChip status={purchase.status} />
        {isReceipt && (
          <Chip
            size="small"
            variant="outlined"
            label={`استلام لأمر الشراء ${purchase.purchase_order?.number ?? ""}`}
            onClick={() => navigate("/purchase-orders")}
          />
        )}
      </Stack>
      <Stack spacing={0.5} sx={{ mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          المورد: {purchase.supplier?.name} — المخزن: {purchase.warehouse?.name} — التاريخ:{" "}
          {formatDate(purchase.purchase_date)}
        </Typography>
      </Stack>

      {!isDraft && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          هذه الفاتورة مؤكدة وتم تحديث المخزون بناءً عليها، لا يمكن تعديل أو حذف أصنافها.
        </Typography>
      )}

      {isDraft && isReceipt && (
        <Alert severity="info" sx={{ mb: 2 }}>
          عدّل كل صنف (✎) إلى الكمية التي وصلت فعلًا وأضف رقم الدفعة وتاريخ الصلاحية، واحذف ما لم يصل بعد. ما لا
          يُستلم الآن يبقى متبقيًا في أمر الشراء لاستلام لاحق.
        </Alert>
      )}

      {isDraft && !isReceipt && (
      <Paper
        component="form"
        onSubmit={onAdd}
        variant="outlined"
        sx={{ p: 1.5, mb: 2 }}
      >
        <Stack spacing={1.5}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "center" }}>
            <Autocomplete
              options={items}
              getOptionLabel={(i) => i.name}
              value={selectedItem}
              onChange={(_, value) => selectItem(value)}
              renderInput={(params) => <TextField {...params} label="الصنف" required />}
              sx={{ flex: 2, minWidth: 200 }}
            />
            <TextField
              label={`الكمية (${selectedItem?.unit || "وحدة التخزين"})`}
              type="number"
              value={line.quantity}
              onChange={(e) => setLine({ ...line, quantity: Number(e.target.value) })}
              required
              sx={{ flex: 1, minWidth: 90 }}
            />
            <TextField
              label="سعر الوحدة"
              type="number"
              value={line.unit_cost}
              onChange={(e) => setLine({ ...line, unit_cost: Number(e.target.value) })}
              required
              sx={{ flex: 1, minWidth: 110 }}
            />
          </Stack>
          {selectedItem?.purchase_unit && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              alignItems={{ sm: "center" }}
              sx={{ bgcolor: "action.hover", borderRadius: 1, p: 1 }}
            >
              <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
                أو أدخل بوحدة الشراء ({selectedItem.purchase_unit} = {factor} {selectedItem.unit}):
              </Typography>
              <TextField
                label={`الكمية (${selectedItem.purchase_unit})`}
                type="number"
                size="small"
                value={purchaseQty}
                onChange={(e) => onPurchaseQtyChange(e.target.value)}
                sx={{ flex: 1, minWidth: 110 }}
              />
              <TextField
                label={`سعر ${selectedItem.purchase_unit}`}
                type="number"
                size="small"
                value={purchaseCost}
                onChange={(e) => onPurchaseCostChange(e.target.value)}
                sx={{ flex: 1, minWidth: 110 }}
              />
            </Stack>
          )}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "center" }}>
            <TextField
              label="رقم الدفعة (اختياري)"
              value={line.batch_number}
              onChange={(e) => setLine({ ...line, batch_number: e.target.value })}
              sx={{ flex: 1 }}
            />
            <TextField
              label="تاريخ الصلاحية (اختياري)"
              type="date"
              value={line.expiry_date}
              onChange={(e) => setLine({ ...line, expiry_date: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ flex: 1 }}
            />
            <Button type="submit" variant="contained" disabled={saving} startIcon={<AddIcon />} sx={{ flexShrink: 0 }}>
              إضافة الصنف
            </Button>
          </Stack>
        </Stack>
      </Paper>
      )}

      <ResponsiveTable
        rowKey="id"
        dataSource={purchase.items ?? []}
        columns={buildPurchaseItemColumns(isDraft ? onDeleteItem : null, isDraft ? setEditingLine : null)}
        pagination={false}
      />
      <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 2, textAlign: "left" }}>
        الإجمالي: {formatMoney(purchase.total_amount)}
      </Typography>

      {isDraft && (
        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button
            variant="contained"
            color="success"
            startIcon={<CheckCircleIcon />}
            disabled={!purchase.items?.length}
            onClick={() => setConfirmOpen(true)}
          >
            تأكيد الفاتورة
          </Button>
        </Stack>
      )}

      <Dialog open={!!editingLine} onClose={() => setEditingLine(null)} fullWidth maxWidth="xs">
        {editingLine && (
          <Box component="form" onSubmit={onSaveLine}>
            <DialogTitle>تعديل {editingLine.item?.name}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <TextField
                  label={`الكمية (${editingLine.item?.unit ?? "وحدة التخزين"})`}
                  type="number"
                  value={editingLine.quantity}
                  onChange={(e) => setEditingLine({ ...editingLine, quantity: Number(e.target.value) })}
                  slotProps={{ htmlInput: { min: 1 } }}
                  required
                />
                <TextField
                  label="سعر الوحدة"
                  type="number"
                  value={editingLine.unit_cost}
                  onChange={(e) => setEditingLine({ ...editingLine, unit_cost: e.target.value })}
                  slotProps={{ htmlInput: { min: 0, step: "any" } }}
                  required
                />
                <TextField
                  label="رقم الدفعة (اختياري)"
                  value={editingLine.batch_number ?? ""}
                  onChange={(e) => setEditingLine({ ...editingLine, batch_number: e.target.value })}
                />
                <TextField
                  label="تاريخ الصلاحية (اختياري)"
                  type="date"
                  value={editingLine.expiry_date?.slice(0, 10) ?? ""}
                  onChange={(e) => setEditingLine({ ...editingLine, expiry_date: e.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setEditingLine(null)}>إلغاء</Button>
              <Button type="submit" variant="contained" disabled={saving}>
                حفظ
              </Button>
            </DialogActions>
          </Box>
        )}
      </Dialog>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>تأكيد الفاتورة</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            بعد التأكيد سيتم تحديث رصيد المخزن بكل الأصناف المدخلة، ولن تتمكن بعدها من تعديل أو حذف أي صنف في هذه
            الفاتورة. هل أنت متأكد؟
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>إلغاء</Button>
          <Button variant="contained" color="success" disabled={confirming} onClick={onConfirm}>
            تأكيد
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function PurchaseDetails({ purchase, onClose }) {
  if (!purchase) return null;

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        <Stack direction="row" spacing={1} alignItems="center">
          <span>فاتورة {purchase.invoice_number ? `#${purchase.invoice_number}` : `رقم ${purchase.id}`}</span>
          <PurchaseStatusChip status={purchase.status} />
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={0.5} sx={{ mb: 2 }}>
          <Typography variant="body2">المورد: {purchase.supplier?.name}</Typography>
          <Typography variant="body2">المخزن: {purchase.warehouse?.name}</Typography>
          <Typography variant="body2">
            التاريخ: {formatDate(purchase.purchase_date)}
          </Typography>
          {purchase.note && <Typography variant="body2">ملاحظة: {purchase.note}</Typography>}
        </Stack>
        <ResponsiveTable
          rowKey="id"
          dataSource={purchase.items ?? []}
          columns={purchaseItemColumns}
          pagination={false}
        />
        <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 2, textAlign: "left" }}>
          الإجمالي: {formatMoney(purchase.total_amount)}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إغلاق</Button>
      </DialogActions>
    </Dialog>
  );
}

const emptyHistoryFilters = { status: "", from_date: "", to_date: "" };

function PurchasesHistory({ refreshKey, onAddItems }) {
  const [filters, setFilters] = useState(emptyHistoryFilters);
  const [viewing, setViewing] = useState(null);
  const { rows, loading, pagination } = usePaginatedList("/purchases", filters, refreshKey);

  const columns = [
    { title: "التاريخ", dataIndex: "purchase_date", render: (v) => formatDate(v) },
    { title: "المورد", dataIndex: ["supplier", "name"] },
    { title: "المخزن", dataIndex: ["warehouse", "name"] },
    { title: "رقم الفاتورة", dataIndex: "invoice_number" },
    { title: "أمر الشراء", dataIndex: ["purchase_order", "number"], render: (v) => v || "—" },
    { title: "الإجمالي", dataIndex: "total_amount", render: (v) => formatMoney(v) },
    { title: "بواسطة", dataIndex: ["user", "name"] },
    { title: "الحالة", dataIndex: "status", render: (v) => <PurchaseStatusChip status={v} /> },
    {
      title: "إجراءات",
      render: (_, record) => (
        <Stack direction="row" spacing={0.5}>
          <IconButton size="small" onClick={() => setViewing(record)} aria-label="عرض التفاصيل">
            <VisibilityIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => onAddItems(record)}
            aria-label={record.status === "confirmed" ? "عرض الأصناف" : "إضافة أصناف"}
          >
            <PlaylistAddIcon fontSize="small" />
          </IconButton>
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          select
          label="الحالة"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">الكل</MenuItem>
          <MenuItem value="draft">مسودة</MenuItem>
          <MenuItem value="confirmed">مؤكدة</MenuItem>
        </TextField>
        <TextField
          label="من تاريخ"
          type="date"
          value={filters.from_date}
          onChange={(e) => setFilters({ ...filters, from_date: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="إلى تاريخ"
          type="date"
          value={filters.to_date}
          onChange={(e) => setFilters({ ...filters, to_date: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Stack>
      <ResponsiveTable
        rowKey="id"
        dataSource={rows}
        columns={columns}
        loading={loading}
        serverPagination={pagination}
      />
      <PurchaseDetails purchase={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

export default function Purchases() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [activePurchase, setActivePurchase] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const bump = () => setRefreshKey((k) => k + 1);

  // Linked from a purchase order ("استلام البضاعة"): open that receipt straight away.
  const openId = searchParams.get("open");
  useEffect(() => {
    if (!openId) return;
    client.get(`/purchases/${openId}`).then(({ data }) => {
      setActivePurchase(data);
      setSearchParams({}, { replace: true });
    });
  }, [openId, setSearchParams]);

  async function openPurchase(record) {
    const { data } = await client.get(`/purchases/${record.id}`);
    setActivePurchase(data);
  }

  function closeEditor() {
    setActivePurchase(null);
    bump();
  }

  function handleCreated(purchase) {
    setModalOpen(false);
    setActivePurchase(purchase);
  }

  if (activePurchase) {
    return (
      <PurchaseItemsEditor
        purchase={activePurchase}
        onChange={setActivePurchase}
        onDone={closeEditor}
      />
    );
  }

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
        سجل المشتريات
      </Typography>
      <PurchasesHistory refreshKey={refreshKey} onAddItems={openPurchase} />

      <Fab
        color="primary"
        onClick={() => setModalOpen(true)}
        aria-label="فاتورة شراء جديدة"
        sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
      >
        <AddIcon />
      </Fab>

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>فاتورة شراء جديدة</DialogTitle>
        <DialogContent>
          <PurchaseHeaderForm onCreated={handleCreated} />
        </DialogContent>
      </Dialog>
    </Box>
  );
}
