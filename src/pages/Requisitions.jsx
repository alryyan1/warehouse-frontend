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
import Divider from "@mui/material/Divider";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TablePagination from "@mui/material/TablePagination";
import CircularProgress from "@mui/material/CircularProgress";
import Badge from "@mui/material/Badge";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../components/NotificationProvider";
import ResponsiveTable from "../components/ResponsiveTable";
import usePaginatedList from "../hooks/usePaginatedList";
import { formatDate } from "../utils/format";

const STATUS_LABEL = {
  draft: { label: "مسودة", color: "default" },
  pending: { label: "قيد الانتظار", color: "warning" },
  approved: { label: "تم الصرف", color: "success" },
  rejected: { label: "مرفوض", color: "error" },
};

// "default" isn't a real theme color (it only works as a Chip/Badge color), so a
// plain color dot (the legend, e.g.) needs its own fallback for that one case.
function statusDotColor(color) {
  return color === "default" ? "grey.400" : `${color}.main`;
}

function getAvailableStock(requisition, line) {
  const stock = line.item?.stocks?.find(
    (s) => s.warehouse_id === requisition.warehouse_id,
  );
  return stock?.quantity ?? 0;
}

function InfoField({ label, value }) {
  if (!value) return null;
  return (
    <Stack direction="row" spacing={0.5} alignItems="baseline">
      <Typography variant="caption" color="text.secondary">
        {label}:
      </Typography>
      <Typography variant="body2" fontWeight={600}>
        {value}
      </Typography>
    </Stack>
  );
}

const emptyHeaderForm = { department_id: "", warehouse_id: "", note: "" };

function today() {
  return new Date().toISOString().slice(0, 10);
}

// Step 1: just the request header (department, warehouse, note). Saved to the DB
// immediately with no items, so the request becomes the active one and items are
// added to it one at a time on the details side — see RequisitionDetailsPanel.
function RequisitionHeaderForm({ onCreated }) {
  const { can, user } = useAuth();
  const seesAllDepartments = can("requisitions.view.all");
  const notify = useNotify();
  const [warehouses, setWarehouses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    ...emptyHeaderForm,
    department_id: user?.department_id ?? "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    client.get("/warehouses").then(({ data }) => {
      const list = data.data ?? data;
      setWarehouses(list);
      const active = list.filter((w) => w.is_active);
      if (active.length === 1) {
        setForm((prev) => ({ ...prev, warehouse_id: active[0].id }));
      }
    });
    if (seesAllDepartments) {
      client
        .get("/departments")
        .then(({ data }) => setDepartments(data.data ?? data));
    }
  }, [seesAllDepartments]);

  async function onSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const { data } = await client.post("/requisitions", {
        ...(seesAllDepartments ? { department_id: form.department_id } : {}),
        warehouse_id: form.warehouse_id,
        note: form.note,
      });
      notify.success("تم إنشاء الطلب، يمكنك الآن إضافة الأصناف");
      setForm({ ...emptyHeaderForm, department_id: user?.department_id ?? "" });
      onCreated(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box component="form" onSubmit={onSubmit}>
      <Stack spacing={2} sx={{ mt: 1 }}>
        {seesAllDepartments && (
          <TextField
            select
            label="القسم"
            value={form.department_id}
            onChange={(e) =>
              setForm({ ...form, department_id: e.target.value })
            }
            required
            fullWidth
          >
            {departments
              .filter((d) => d.is_active)
              .map((d) => (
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
          {warehouses
            .filter((w) => w.is_active)
            .map((w) => (
              <MenuItem key={w.id} value={w.id}>
                {w.name}
              </MenuItem>
            ))}
        </TextField>
        <TextField
          label="ملاحظة (اختياري)"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          multiline
          rows={2}
          fullWidth
        />
        <Button type="submit" variant="contained" disabled={saving} fullWidth>
          إنشاء الطلب ومتابعة إضافة الأصناف
        </Button>
      </Stack>
    </Box>
  );
}

// Shows the active request's header info: status, department, warehouse,
// requester, date and any note — its own column, separate from the items editor.
function RequisitionInfoPanel({ requisition }) {
  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <Typography variant="subtitle1" fontWeight={700}>
          طلب رقم {requisition.daily_number ?? requisition.id}
        </Typography>
        <Chip
          size="small"
          label={STATUS_LABEL[requisition.status].label}
          color={STATUS_LABEL[requisition.status].color}
        />
      </Stack>

      <Stack spacing={0.75}>
        <InfoField label="الرقم التسلسلي" value={requisition.id} />
        <InfoField label="القسم" value={requisition.department?.name} />
        <InfoField label="المخزن" value={requisition.warehouse?.name} />
        <InfoField
          label="مقدّم الطلب"
          value={requisition.requested_by_user?.name}
        />
        <InfoField
          label="التاريخ"
          value={formatDate(requisition.created_at)}
        />
        {requisition.status === "rejected" && (
          <InfoField
            label="بواسطة"
            value={requisition.reviewed_by_user?.name}
          />
        )}
      </Stack>

      {(requisition.note ||
        (requisition.status === "rejected" && requisition.review_note)) && (
        <Stack
          spacing={0.5}
          sx={{
            mt: 1.5,
            pt: 1.5,
            borderTop: "1px solid",
            borderColor: "divider",
          }}
        >
          {requisition.note && (
            <Typography variant="caption" color="text.secondary">
              ملاحظة الطالب: {requisition.note}
            </Typography>
          )}
          {requisition.status === "rejected" && requisition.review_note && (
            <Typography variant="caption" color="error.main">
              سبب الرفض: {requisition.review_note}
            </Typography>
          )}
        </Stack>
      )}
    </Box>
  );
}

// Step 2: the items side. Lets the owning department add/remove items one at a
// time while the request is still pending, and shows the approve/reject controls
// to whoever can review it.
function RequisitionDetailsPanel({
  requisition,
  onChange,
  onReviewed,
}) {
  const { can, user } = useAuth();
  const seesAllDepartments = can("requisitions.view.all");
  const notify = useNotify();
  const [items, setItems] = useState([]);
  const [itemId, setItemId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [approvals, setApprovals] = useState({});
  const [rejecting, setRejecting] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const [saving, setSaving] = useState(false);

  const isDraft = requisition.status === "draft";
  const isPending = requisition.status === "pending";
  const isOwnDepartment =
    seesAllDepartments || requisition.department_id === user?.department_id;
  const canEditItems =
    isDraft && can("requisitions.create") && isOwnDepartment;
  const canSubmit = canEditItems;
  const canApprove = can("requisitions.approve") && isPending;
  const canReject = can("requisitions.reject") && isPending;

  useEffect(() => {
    if (canEditItems) {
      client.get("/items").then(({ data }) => setItems(data.data ?? data));
    }
  }, [canEditItems]);

  useEffect(() => {
    const initial = {};
    for (const line of requisition.items ?? []) {
      initial[line.id] = Math.min(
        line.requested_quantity,
        getAvailableStock(requisition, line),
      );
    }
    setApprovals(initial);
    setRejecting(false);
    setReviewNote("");
  }, [requisition]);

  const selectedItem = items.find((i) => i.id === itemId) ?? null;
  const availableItems = items.filter(
    (i) => !requisition.items?.some((line) => line.item_id === i.id),
  );

  async function onAddItem(e) {
    e.preventDefault();
    if (adding || !itemId) return;
    setAdding(true);
    try {
      const { data } = await client.post(
        `/requisitions/${requisition.id}/items`,
        { item_id: itemId, quantity },
      );
      notify.success("تمت إضافة الصنف");
      setItemId(null);
      setQuantity(1);
      onChange(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  async function onDeleteItem(line) {
    try {
      const { data } = await client.delete(
        `/requisitions/${requisition.id}/items/${line.id}`,
      );
      notify.success("تم حذف الصنف");
      onChange(data);
    } catch (err) {
      notify.error(errorMessage(err));
    }
  }

  async function handleSubmit() {
    setSaving(true);
    try {
      const { data } = await client.post(
        `/requisitions/${requisition.id}/submit`,
      );
      notify.success("تم إرسال الطلب لأمين المخزن للمراجعة");
      onChange(data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleApprove() {
    setSaving(true);
    try {
      const { data } = await client.post(
        `/requisitions/${requisition.id}/approve`,
        {
          items: Object.entries(approvals).map(
            ([requisition_item_id, approved_quantity]) => ({
              requisition_item_id: Number(requisition_item_id),
              approved_quantity: Number(approved_quantity),
            }),
          ),
        },
      );
      notify.success("تم اعتماد الطلب وصرفه بنجاح");
      onChange(data);
      onReviewed();
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleReject() {
    setSaving(true);
    try {
      const { data } = await client.post(
        `/requisitions/${requisition.id}/reject`,
        { review_note: reviewNote },
      );
      notify.success("تم رفض الطلب");
      onChange(data);
      onReviewed();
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
            onChange={(e) =>
              setApprovals({ ...approvals, [record.id]: e.target.value })
            }
            slotProps={{
              htmlInput: {
                min: 0,
                max: Math.min(
                  record.requested_quantity,
                  getAvailableStock(requisition, record),
                ),
              },
            }}
            sx={{ width: 90 }}
          />
        ) : (
          (v ?? "—")
        ),
    },
    ...(canEditItems
      ? [
          {
            title: "إجراءات",
            render: (_, record) => (
              <IconButton
                size="small"
                color="error"
                onClick={() => onDeleteItem(record)}
                aria-label="حذف الصنف"
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            ),
          },
        ]
      : []),
  ];

  return (
    <Box>
      {canEditItems && (
        <Paper
          component="form"
          onSubmit={onAddItem}
          variant="outlined"
          dir="ltr"
          style={{ direction: "ltr" }}
          sx={{ p: 1, mb: 1.5, borderRadius: 1.5 }}
        >
          <Typography
            variant="caption"
            fontWeight={700}
            sx={{ mb: 1, display: "block" }}
          >
            إضافة صنف
          </Typography>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            useFlexGap
          >
            <Autocomplete
              size="small"
              options={availableItems}
              getOptionLabel={(i) => i.name}
              value={selectedItem}
              onChange={(_, value) => setItemId(value?.id ?? null)}
              renderInput={(params) => (
                <TextField {...params} label="الصنف" required />
              )}
              slotProps={{
                popper: { style: { direction: "ltr" } },
                paper: { style: { direction: "ltr" } },
                listbox: {
                  style: { direction: "ltr", textAlign: "left" },
                },
              }}
              sx={{ flex: 2, minWidth: 180 }}
            />
            <TextField
              size="small"
              label="الكمية"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              required
              slotProps={{ htmlInput: { min: 1 } }}
              sx={{ flex: 1, minWidth: 100 }}
            />
            <Button
              type="submit"
              size="small"
              variant="contained"
              disabled={adding}
              startIcon={<AddIcon />}
              sx={{ flexShrink: 0 }}
            >
              إضافة
            </Button>
          </Stack>
        </Paper>
      )}

      <Typography
        variant="caption"
        fontWeight={700}
        sx={{ mb: 0.5, display: "block" }}
      >
        الأصناف
      </Typography>
      <Box
        dir="ltr"
        style={{ direction: "ltr" }}
        sx={{ maxHeight: 240, overflowY: "auto" }}
      >
        <ResponsiveTable
          rowKey="id"
          dataSource={requisition.items ?? []}
          columns={columns}
          pagination={false}
          emptyText="لم تتم إضافة أي صنف بعد"
        />
      </Box>

      {rejecting && (
        <TextField
          label="سبب الرفض (اختياري)"
          value={reviewNote}
          onChange={(e) => setReviewNote(e.target.value)}
          multiline
          rows={2}
          fullWidth
          size="small"
          sx={{ mt: 1.5 }}
        />
      )}

      {canSubmit && (
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          sx={{
            mt: 1.5,
            pt: 1.5,
            borderTop: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography variant="caption" color="text.secondary">
            {requisition.items?.length
              ? "تأكد من اكتمال الأصناف قبل الإرسال"
              : "أضف صنفًا واحدًا على الأقل قبل الإرسال"}
          </Typography>
          <Button
            size="small"
            variant="contained"
            onClick={handleSubmit}
            disabled={saving || !requisition.items?.length}
            startIcon={<SendOutlinedIcon />}
          >
            إرسال للمراجعة
          </Button>
        </Stack>
      )}

      {(canApprove || canReject) && (
        <Stack
          direction="row"
          spacing={1}
          justifyContent="flex-end"
          sx={{
            mt: 1.5,
            pt: 1.5,
            borderTop: "1px solid",
            borderColor: "divider",
          }}
        >
          {canReject && !rejecting && (
            <Button
              size="small"
              color="error"
              onClick={() => setRejecting(true)}
            >
              رفض
            </Button>
          )}
          {canReject && rejecting && (
            <Button
              size="small"
              color="error"
              variant="contained"
              onClick={handleReject}
              disabled={saving}
            >
              تأكيد الرفض
            </Button>
          )}
          {canApprove && !rejecting && (
            <Button
              size="small"
              variant="contained"
              onClick={handleApprove}
              disabled={saving || !requisition.items?.length}
            >
              اعتماد وصرف
            </Button>
          )}
        </Stack>
      )}
    </Box>
  );
}

function RequisitionSquare({ record, isActive, onClick }) {
  const itemsCount = record.items?.length ?? 0;
  return (
    <Badge
      badgeContent={itemsCount}
      showZero
      color={STATUS_LABEL[record.status].color}
      overlap="circular"
      sx={{ "& .MuiBadge-badge": { fontSize: 10, height: 16, minWidth: 16 } }}
    >
      <Box
        onClick={onClick}
        title={`طلب رقم ${record.daily_number ?? record.id} (تسلسلي: ${record.id}) — ${STATUS_LABEL[record.status].label} — ${formatDate(record.created_at)} — ${itemsCount} صنف`}
        sx={{
          width: 44,
          height: 44,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 1.25,
          border: "1px solid",
          borderColor: isActive ? "primary.main" : "divider",
          bgcolor: isActive ? "primary.main" : "background.paper",
          color: isActive ? "primary.contrastText" : "text.primary",
          fontWeight: 700,
          fontSize: 13,
          cursor: "pointer",
          boxShadow: isActive ? 2 : 0,
          transition:
            "box-shadow 150ms ease, transform 150ms ease, opacity 150ms ease",
          "&:hover": { boxShadow: 1, transform: "translateY(-1px)" },
        }}
      >
        {record.daily_number ?? record.id}
      </Box>
    </Badge>
  );
}

export default function Requisitions() {
  const { user, can } = useAuth();
  const seesAllDepartments = can("requisitions.view.all");
  const [departments, setDepartments] = useState([]);
  const [status, setStatus] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [date, setDate] = useState(today());
  const [createOpen, setCreateOpen] = useState(false);
  const [active, setActive] = useState(null);

  const {
    rows,
    loading,
    pagination,
    reload: load,
  } = usePaginatedList("/requisitions", {
    status,
    department_id: seesAllDepartments ? departmentId : "",
    date,
  });

  useEffect(() => {
    if (seesAllDepartments) {
      client
        .get("/departments")
        .then(({ data }) => setDepartments(data.data ?? data));
    }
  }, [seesAllDepartments]);

  function handleCreated(requisition) {
    setCreateOpen(false);
    setActive(requisition);
    load();
  }

  function closeActive(refresh) {
    setActive(null);
    if (refresh) load();
  }

  return (
    <Box>
      {/* Page header */}

      {/* Filters */}
      <Paper variant="outlined" sx={{ p: 1, mb: 1.5, borderRadius: 1.5 }}>
        <Stack direction="row" flexWrap="wrap" spacing={1} alignItems="center">
          <TextField
            label="التاريخ"
            type="date"
            size="small"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ minWidth: 150 }}
          />
          <TextField
            select
            size="small"
            label="الحالة"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">الكل</MenuItem>
            <MenuItem value="draft">مسودة</MenuItem>
            <MenuItem value="pending">قيد الانتظار</MenuItem>
            <MenuItem value="approved">تم الصرف</MenuItem>
            <MenuItem value="rejected">مرفوض</MenuItem>
          </TextField>
          {seesAllDepartments && (
            <TextField
              select
              size="small"
              label="القسم"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="">كل الأقسام</MenuItem>
              {departments.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </TextField>
          )}
          {can("requisitions.create") &&
            (seesAllDepartments || user?.department_id) && (
              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon />}
                onClick={() => setCreateOpen(true)}
              >
                إنشاء طلب جديد
              </Button>
            )}
        </Stack>
      </Paper>

      {/* List + details */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={1.5}
        alignItems="flex-start"
      >
        <Paper
          variant="outlined"
          sx={{
            flex: active
              ? { xs: "1 1 100%", md: 0.7 }
              : { xs: "1 1 100%", md: 3 },
            width: "100%",
            minWidth: 0,
            borderRadius: 1.5,
            p: 1.5,
            transition: "flex-basis 350ms ease",
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
            <Typography variant="subtitle2" fontWeight={700}>
              الطلبات
            </Typography>
            <Chip size="small" label={pagination.total} />
          </Stack>
          <Divider sx={{ mb: 1 }} />

          <Stack direction="row" flexWrap="wrap" sx={{ gap: 0.5, mb: 1 }}>
            {Object.entries(STATUS_LABEL).map(([key, { label, color }]) => (
              <Stack
                key={key}
                direction="row"
                alignItems="center"
                spacing={0.5}
              >
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: statusDotColor(color),
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  {label}
                </Typography>
              </Stack>
            ))}
          </Stack>

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
              <CircularProgress size={22} />
            </Box>
          ) : rows.length === 0 ? (
            <Stack
              alignItems="center"
              spacing={0.5}
              sx={{ py: 2, color: "text.secondary" }}
            >
              <InboxOutlinedIcon />
              <Typography variant="body2" color="text.secondary">
                لا توجد طلبات مطابقة
              </Typography>
            </Stack>
          ) : (
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 0.75,
                maxHeight: 260,
                overflowY: "auto",
              }}
            >
              {rows.map((record) => (
                <RequisitionSquare
                  key={record.id}
                  record={record}
                  isActive={active?.id === record.id}
                  onClick={() => setActive(record)}
                />
              ))}
            </Box>
          )}

          {pagination.total > pagination.rowsPerPage && (
            <TablePagination
              component="div"
              count={pagination.total}
              page={pagination.page}
              onPageChange={(_, p) => pagination.onPageChange(p)}
              rowsPerPage={pagination.rowsPerPage}
              rowsPerPageOptions={[pagination.rowsPerPage]}
              labelDisplayedRows={({ from, to, count }) =>
                `${from}–${to} من ${count}`
              }
              sx={{ "& .MuiToolbar-root": { minHeight: 40, pl: 0 } }}
            />
          )}
        </Paper>

        {active ? (
          <>
            <Paper
              variant="outlined"
              sx={{
                flex: { xs: "1 1 100%", md: 3 },
                width: "100%",
                minWidth: 0,
                borderRadius: 1.5,
                p: 1.5,
              }}
            >
              <RequisitionDetailsPanel
                requisition={active}
                onChange={setActive}
                onReviewed={() => closeActive(true)}
              />
            </Paper>

            <Paper
              variant="outlined"
              sx={{
                flex: { xs: "1 1 100%", md: 0.7 },
                width: "100%",
                minWidth: 0,
                borderRadius: 1.5,
                p: 1.5,
              }}
            >
              <RequisitionInfoPanel requisition={active} />
            </Paper>
          </>
        ) : (
          <Box
            sx={{
              flex: { xs: "1 1 100%", md: 2 },
              width: "100%",
              minWidth: 0,
            }}
          >
            <Paper
              variant="outlined"
              sx={{
                p: 3,
                borderRadius: 1.5,
                textAlign: "center",
                color: "text.secondary",
              }}
            >
              <AssignmentOutlinedIcon
                sx={{ fontSize: 32, mb: 1, opacity: 0.5 }}
              />
              <Typography variant="body2" fontWeight={600}>
                اختر طلبًا من القائمة لعرض تفاصيله
              </Typography>
              <Typography variant="caption">
                أو أنشئ طلبًا جديدًا بالضغط على الزر أعلاه
              </Typography>
            </Paper>
          </Box>
        )}
      </Stack>

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>إنشاء طلب جديد</DialogTitle>
        <DialogContent>
          <RequisitionHeaderForm onCreated={handleCreated} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>إلغاء</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
