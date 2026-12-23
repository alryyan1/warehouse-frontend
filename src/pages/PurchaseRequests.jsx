import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/VisibilityOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../components/NotificationProvider";
import ResponsiveTable from "../components/ResponsiveTable";
import ItemLinesEditor, { emptyItemLine } from "../components/ItemLinesEditor";
import usePaginatedList from "../hooks/usePaginatedList";
import { formatDate, formatDateTime } from "../utils/format";

const purchaseRequestStatuses = {
  pending: { label: "بانتظار الاعتماد", color: "warning" },
  approved: { label: "معتمد", color: "info" },
  ordered: { label: "صدر له أمر شراء", color: "success" },
  rejected: { label: "مرفوض", color: "error" },
  cancelled: { label: "ملغى", color: "default" },
};

function StatusChip({ status }) {
  const s = purchaseRequestStatuses[status] ?? { label: status, color: "default" };
  return <Chip size="small" label={s.label} color={s.color} />;
}

function CreateRequestDialog({ open, onClose, onCreated }) {
  const notify = useNotify();
  const [warehouses, setWarehouses] = useState([]);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ warehouse_id: "", needed_by: "", note: "" });
  const [lines, setLines] = useState([{ ...emptyItemLine }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    client.get("/warehouses").then(({ data }) => setWarehouses((data.data ?? data).filter((w) => w.is_active)));
    client.get("/items").then(({ data }) => setItems(data.data ?? data));
    setForm({ warehouse_id: "", needed_by: "", note: "" });
    setLines([{ ...emptyItemLine }]);
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await client.post("/purchase-requests", {
        ...form,
        needed_by: form.needed_by || null,
        items: lines.map(({ item_id, quantity }) => ({ item_id, quantity })),
      });
      notify.success(`تم إرسال طلب الشراء ${data.number}`);
      onCreated(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>طلب شراء جديد</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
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
              <TextField
                label="مطلوب قبل (اختياري)"
                type="date"
                value={form.needed_by}
                onChange={(e) => setForm({ ...form, needed_by: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
              />
            </Stack>
            <TextField
              label="ملاحظة (اختياري)"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              fullWidth
            />
            <Typography fontWeight={700}>الأصناف المطلوبة</Typography>
            <ItemLinesEditor items={items} lines={lines} onChange={setLines} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>إلغاء</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            إرسال للاعتماد
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function RequestDetails({ request, onClose, onChanged }) {
  const { user, can } = useAuth();
  const navigate = useNavigate();
  const notify = useNotify();
  const [reviewNote, setReviewNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setReviewNote(""), [request?.id]);

  if (!request) return null;

  const isPending = request.status === "pending";
  const canReview = can("purchase_requests.approve") && isPending;
  const canCancel =
    ["pending", "approved"].includes(request.status) &&
    (request.requested_by === user?.id || can("purchase_requests.approve"));
  const canOrder = request.status === "approved" && can("purchase_orders.create");

  async function act(action, successMessage) {
    setBusy(true);
    try {
      const { data } = await client.post(`/purchase-requests/${request.id}/${action}`, { review_note: reviewNote || null });
      notify.success(successMessage);
      onChanged(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    { title: "الصنف", dataIndex: ["item", "name"] },
    { title: "الكمية", dataIndex: "quantity", render: (v, line) => `${v} ${line.item?.unit ?? ""}` },
  ];

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        <Stack direction="row" spacing={1} alignItems="center">
          <span>طلب الشراء {request.number}</span>
          <StatusChip status={request.status} />
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={0.5} sx={{ mb: 2 }}>
          <Typography variant="body2">المخزن: {request.warehouse?.name}</Typography>
          <Typography variant="body2">
            مقدم الطلب: {request.requested_by_user?.name} — {formatDateTime(request.created_at)}
          </Typography>
          {request.needed_by && <Typography variant="body2">مطلوب قبل: {formatDate(request.needed_by)}</Typography>}
          {request.note && <Typography variant="body2">ملاحظة: {request.note}</Typography>}
          {request.reviewed_by_user && (
            <Typography variant="body2">
              راجعه: {request.reviewed_by_user.name} — {formatDateTime(request.reviewed_at)}
              {request.review_note ? ` — ${request.review_note}` : ""}
            </Typography>
          )}
        </Stack>
        <ResponsiveTable rowKey="id" dataSource={request.items ?? []} columns={columns} pagination={false} />
        {canReview && (
          <TextField
            label="ملاحظة المراجعة (اختياري)"
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            fullWidth
            sx={{ mt: 2 }}
          />
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
        <Button onClick={onClose}>إغلاق</Button>
        {canCancel && (
          <Button color="inherit" disabled={busy} onClick={() => act("cancel", "تم إلغاء الطلب")}>
            إلغاء الطلب
          </Button>
        )}
        {canReview && (
          <Button color="error" disabled={busy} onClick={() => act("reject", "تم رفض الطلب")}>
            رفض
          </Button>
        )}
        {canReview && (
          <Button variant="contained" disabled={busy} onClick={() => act("approve", "تم اعتماد الطلب")}>
            اعتماد
          </Button>
        )}
        {canOrder && (
          <Button variant="contained" color="success" onClick={() => navigate(`/purchase-orders?from_request=${request.id}`)}>
            إنشاء أمر شراء
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

export default function PurchaseRequests() {
  const { can } = useAuth();
  const [filters, setFilters] = useState({ status: "" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState(null);
  const { rows, loading, pagination } = usePaginatedList("/purchase-requests", filters, refreshKey);
  const refresh = () => setRefreshKey((k) => k + 1);

  const columns = [
    { title: "الرقم", dataIndex: "number" },
    { title: "التاريخ", dataIndex: "created_at", render: (v) => formatDate(v) },
    { title: "المخزن", dataIndex: ["warehouse", "name"] },
    { title: "مقدم الطلب", dataIndex: ["requested_by_user", "name"] },
    { title: "الأصناف", dataIndex: "items", render: (v) => v?.length ?? 0 },
    { title: "مطلوب قبل", dataIndex: "needed_by", render: (v) => (v ? formatDate(v) : "—") },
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
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">الكل</MenuItem>
          {Object.entries(purchaseRequestStatuses).map(([value, s]) => (
            <MenuItem key={value} value={value}>
              {s.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <ResponsiveTable rowKey="id" dataSource={rows} columns={columns} loading={loading} serverPagination={pagination} />

      {can("purchase_requests.create") && (
        <Fab
          color="primary"
          onClick={() => setCreating(true)}
          aria-label="طلب شراء جديد"
          sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
        >
          <AddIcon />
        </Fab>
      )}

      <CreateRequestDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={() => {
          setCreating(false);
          refresh();
        }}
      />
      <RequestDetails
        request={viewing}
        onClose={() => setViewing(null)}
        onChanged={(updated) => {
          setViewing(updated);
          refresh();
        }}
      />
    </Box>
  );
}
