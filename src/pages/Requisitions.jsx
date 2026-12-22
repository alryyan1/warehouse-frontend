import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Autocomplete from "@mui/material/Autocomplete";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Fab from "@mui/material/Fab";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import VisibilityIcon from "@mui/icons-material/VisibilityOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../components/NotificationProvider";
import ResponsiveTable from "../components/ResponsiveTable";
import usePaginatedList from "../hooks/usePaginatedList";
import { formatDate } from "../utils/format";

const STATUS_LABEL = {
  pending: { label: "قيد الانتظار", color: "warning" },
  approved: { label: "تم الصرف", color: "success" },
  rejected: { label: "مرفوض", color: "error" },
};

function getAvailableStock(requisition, line) {
  const stock = line.item?.stocks?.find((s) => s.warehouse_id === requisition.warehouse_id);
  return stock?.quantity ?? 0;
}

const emptyLine = { item_id: null, quantity: 1 };
const emptyForm = { department_id: "", warehouse_id: "", note: "" };

function RequisitionForm({ onDone, onClose }) {
  const { can } = useAuth();
  // Users who see every department pick one; department staff always request for their own.
  const seesAllDepartments = can("requisitions.view.all");
  const notify = useNotify();
  const [items, setItems] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [lines, setLines] = useState([{ ...emptyLine }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    client.get("/items").then(({ data }) => setItems(data.data ?? data));
    client.get("/warehouses").then(({ data }) => setWarehouses(data.data ?? data));
    if (seesAllDepartments) {
      client.get("/departments").then(({ data }) => setDepartments(data.data ?? data));
    }
  }, [seesAllDepartments]);

  function updateLine(index, patch) {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function addLine() {
    setLines((prev) => [...prev, { ...emptyLine }]);
  }

  function removeLine(index) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await client.post("/requisitions", {
        ...(seesAllDepartments ? { department_id: form.department_id } : {}),
        warehouse_id: form.warehouse_id,
        note: form.note,
        items: lines.map((l) => ({ item_id: l.item_id, quantity: l.quantity })),
      });
      notify.success("تم إرسال الطلب بنجاح");
      setForm(emptyForm);
      setLines([{ ...emptyLine }]);
      onDone();
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <Box component="form" onSubmit={onSubmit}>
        <DialogTitle>طلب صرف جديد</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {seesAllDepartments && (
              <TextField
                select
                label="القسم"
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                required
                fullWidth
              >
                {departments.filter((d) => d.is_active).map((d) => (
                  <MenuItem key={d.id} value={d.id}>
                    {d.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <TextField
              select
              label="المخزن"
              value={form.warehouse_id}
              onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}
              required
              fullWidth
            >
              {warehouses.filter((w) => w.is_active).map((w) => (
                <MenuItem key={w.id} value={w.id}>
                  {w.name}
                </MenuItem>
              ))}
            </TextField>

            <Typography variant="subtitle2" fontWeight={700}>
              الأصناف
            </Typography>

            <Stack spacing={1.5}>
              {lines.map((line, index) => {
                const selectedItem = items.find((i) => i.id === line.item_id) ?? null;
                return (
                  <Paper key={index} variant="outlined" sx={{ p: 1.5 }}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "center" }}>
                      <Autocomplete
                        options={items}
                        getOptionLabel={(i) => i.name}
                        value={selectedItem}
                        onChange={(_, value) => updateLine(index, { item_id: value?.id ?? null })}
                        renderInput={(params) => <TextField {...params} label="الصنف" required />}
                        sx={{ flex: 2, minWidth: 200 }}
                      />
                      <TextField
                        label="الكمية"
                        type="number"
                        value={line.quantity}
                        onChange={(e) => updateLine(index, { quantity: Number(e.target.value) })}
                        required
                        sx={{ flex: 1, minWidth: 90 }}
                      />
                      <IconButton
                        color="error"
                        onClick={() => removeLine(index)}
                        disabled={lines.length === 1}
                        aria-label="حذف الصنف"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>

            <Button startIcon={<AddIcon />} onClick={addLine} sx={{ alignSelf: "flex-start" }}>
              إضافة صنف
            </Button>

            <TextField
              label="ملاحظة"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              multiline
              rows={2}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>إلغاء</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            إرسال الطلب
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function RequisitionDetails({ requisition, onClose, onDone }) {
  const { can } = useAuth();
  const notify = useNotify();
  const [approvals, setApprovals] = useState({});
  const [rejecting, setRejecting] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (requisition) {
      const initial = {};
      for (const line of requisition.items ?? []) {
        initial[line.id] = Math.min(line.requested_quantity, getAvailableStock(requisition, line));
      }
      setApprovals(initial);
      setRejecting(false);
      setReviewNote("");
    }
  }, [requisition]);

  if (!requisition) return null;

  const isPending = requisition.status === "pending";
  const canApprove = can("requisitions.approve") && isPending;
  const canReject = can("requisitions.reject") && isPending;

  async function handleApprove() {
    setSaving(true);
    try {
      await client.post(`/requisitions/${requisition.id}/approve`, {
        items: Object.entries(approvals).map(([requisition_item_id, approved_quantity]) => ({
          requisition_item_id: Number(requisition_item_id),
          approved_quantity: Number(approved_quantity),
        })),
      });
      notify.success("تم اعتماد الطلب وصرفه بنجاح");
      onDone();
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleReject() {
    setSaving(true);
    try {
      await client.post(`/requisitions/${requisition.id}/reject`, { review_note: reviewNote });
      notify.success("تم رفض الطلب");
      onDone();
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    { title: "الصنف", dataIndex: ["item", "name"] },
    {
      title: "الرصيد الحالي",
      render: (_, record) => getAvailableStock(requisition, record),
    },
    { title: "الكمية المطلوبة", dataIndex: "requested_quantity" },
    {
      title: "الكمية المصروفة",
      dataIndex: "approved_quantity",
      render: (v, record) =>
        canApprove ? (
          <TextField
            type="number"
            size="small"
            value={approvals[record.id] ?? 0}
            onChange={(e) => setApprovals({ ...approvals, [record.id]: e.target.value })}
            slotProps={{
              htmlInput: {
                min: 0,
                max: Math.min(record.requested_quantity, getAvailableStock(requisition, record)),
              },
            }}
            sx={{ width: 90 }}
          />
        ) : (
          v ?? "—"
        ),
    },
  ];

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>طلب رقم {requisition.id}</DialogTitle>
      <DialogContent>
        <Stack spacing={0.5} sx={{ mb: 2 }}>
          <Typography variant="body2">القسم: {requisition.department?.name}</Typography>
          <Typography variant="body2">المخزن: {requisition.warehouse?.name}</Typography>
          <Typography variant="body2">مقدّم الطلب: {requisition.requested_by_user?.name}</Typography>
          <Typography variant="body2">
            التاريخ: {formatDate(requisition.created_at)}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="body2">الحالة:</Typography>
            <Chip
              size="small"
              label={STATUS_LABEL[requisition.status].label}
              color={STATUS_LABEL[requisition.status].color}
            />
          </Stack>
          {requisition.note && <Typography variant="body2">ملاحظة الطالب: {requisition.note}</Typography>}
          {requisition.status === "rejected" && (
            <>
              <Typography variant="body2">بواسطة: {requisition.reviewed_by_user?.name}</Typography>
              {requisition.review_note && (
                <Typography variant="body2">سبب الرفض: {requisition.review_note}</Typography>
              )}
            </>
          )}
        </Stack>

        <ResponsiveTable rowKey="id" dataSource={requisition.items ?? []} columns={columns} pagination={false} />

        {rejecting && (
          <TextField
            label="سبب الرفض (اختياري)"
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            multiline
            rows={2}
            fullWidth
            sx={{ mt: 2 }}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إغلاق</Button>
        {canReject && !rejecting && (
          <Button color="error" onClick={() => setRejecting(true)}>
            رفض
          </Button>
        )}
        {canReject && rejecting && (
          <Button color="error" variant="contained" onClick={handleReject} disabled={saving}>
            تأكيد الرفض
          </Button>
        )}
        {canApprove && !rejecting && (
          <Button variant="contained" onClick={handleApprove} disabled={saving}>
            اعتماد وصرف
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

export default function Requisitions() {
  const { user, can } = useAuth();
  const seesAllDepartments = can("requisitions.view.all");
  const [departments, setDepartments] = useState([]);
  const [status, setStatus] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [viewing, setViewing] = useState(null);

  const {
    rows,
    loading,
    pagination,
    reload: load,
  } = usePaginatedList("/requisitions", {
    status,
    department_id: seesAllDepartments ? departmentId : "",
  });

  useEffect(() => {
    if (seesAllDepartments) {
      client.get("/departments").then(({ data }) => setDepartments(data.data ?? data));
    }
  }, [seesAllDepartments]);

  function closeViewer(refresh) {
    setViewing(null);
    if (refresh) load();
  }

  const columns = [
    { title: "التاريخ", dataIndex: "created_at", render: (v) => formatDate(v) },
    { title: "القسم", dataIndex: ["department", "name"] },
    { title: "المخزن", dataIndex: ["warehouse", "name"] },
    {
      title: "الحالة",
      dataIndex: "status",
      render: (v) => <Chip size="small" label={STATUS_LABEL[v].label} color={STATUS_LABEL[v].color} />,
    },
    {
      title: "التفاصيل",
      render: (_, record) => (
        <IconButton size="small" onClick={() => setViewing(record)} aria-label="عرض التفاصيل">
          <VisibilityIcon fontSize="small" />
        </IconButton>
      ),
    },
  ];

  return (
    <Box>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          select
          label="الحالة"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">الكل</MenuItem>
          <MenuItem value="pending">قيد الانتظار</MenuItem>
          <MenuItem value="approved">تم الصرف</MenuItem>
          <MenuItem value="rejected">مرفوض</MenuItem>
        </TextField>
        {seesAllDepartments && (
          <TextField
            select
            label="القسم"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">كل الأقسام</MenuItem>
            {departments.map((d) => (
              <MenuItem key={d.id} value={d.id}>
                {d.name}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Stack>

      <ResponsiveTable
        rowKey="id"
        dataSource={rows}
        columns={columns}
        loading={loading}
        serverPagination={pagination}
      />

      {can("requisitions.create") && (seesAllDepartments || user?.department_id) && (
        <Fab
          color="primary"
          onClick={() => setFormOpen(true)}
          aria-label="إضافة طلب"
          sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
        >
          <AddIcon />
        </Fab>
      )}

      {formOpen && (
        <RequisitionForm
          onClose={() => setFormOpen(false)}
          onDone={() => {
            setFormOpen(false);
            load();
          }}
        />
      )}

      <RequisitionDetails
        requisition={viewing}
        onClose={() => closeViewer(false)}
        onDone={() => closeViewer(true)}
      />
    </Box>
  );
}
