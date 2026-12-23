import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useNotify } from "../components/NotificationProvider";
import { useConfirm } from "../components/ConfirmProvider";
import ResponsiveTable from "../components/ResponsiveTable";

const emptyForm = { name: "", username: "", password: "", role: "department_staff", department_id: "", is_active: true };

export default function Users() {
  const notify = useNotify();
  const confirm = useConfirm();
  const [data, setData] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roleOptions, setRoleOptions] = useState({ roles: [], permissions: {} });
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get("/users");
      setData(data.data ?? data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    client.get("/departments").then(({ data }) => setDepartments(data.data ?? data));
    client.get("/roles").then(({ data }) => setRoleOptions(data));
  }, []);

  const selectedRole = roleOptions.roles.find((r) => r.name === form.role);
  // Same rule as the backend: a role that requests but can't see other departments works for its own.
  const needsDepartment =
    !!selectedRole &&
    selectedRole.permissions.includes("requisitions.create") &&
    !selectedRole.permissions.includes("requisitions.view.all");

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(record) {
    setEditing(record);
    setForm({ ...emptyForm, ...record, password: "", department_id: record.department_id ?? "" });
    setModalOpen(true);
  }

  async function handleDelete(record) {
    const ok = await confirm({ title: "تأكيد الحذف؟", description: `سيتم حذف "${record.name}"` });
    if (!ok) return;
    try {
      await client.delete(`/users/${record.id}`);
      notify.success("تم الحذف");
      load();
    } catch (err) {
      notify.error(errorMessage(err));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, department_id: form.department_id || null };
      if (editing && !payload.password) delete payload.password;

      if (editing) {
        await client.put(`/users/${editing.id}`, payload);
        notify.success("تم التعديل");
      } else {
        await client.post("/users", payload);
        notify.success("تم الإضافة");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    { title: "الاسم", dataIndex: "name" },
    { title: "اسم المستخدم", dataIndex: "username" },
    {
      title: "الدور",
      dataIndex: "role",
      render: (v, record) => (
        <Chip size="small" label={record.role_label ?? v} color={v === "admin" ? "primary" : "default"} />
      ),
    },
    { title: "القسم", dataIndex: ["department", "name"], render: (v) => v || "—" },
    {
      title: "الحالة",
      dataIndex: "is_active",
      render: (v) => <Chip size="small" label={v ? "فعال" : "موقوف"} color={v ? "success" : "default"} />,
    },
    {
      title: "إجراءات",
      render: (_, record) => (
        <Stack direction="row" spacing={0.5}>
          <IconButton size="small" onClick={() => openEdit(record)} aria-label={`تعديل ${record.name}`}>
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            color="error"
            onClick={() => handleDelete(record)}
            aria-label={`حذف ${record.name}`}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Stack>
      ),
    },
  ];

  return (
    <Box>
      <ResponsiveTable rowKey="id" dataSource={data} columns={columns} loading={loading} />

      <Fab
        color="primary"
        onClick={openCreate}
        aria-label="إضافة مستخدم"
        sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
      >
        <AddIcon />
      </Fab>

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>{editing ? "تعديل مستخدم" : "إضافة مستخدم"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="الاسم"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label="اسم المستخدم"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label="كلمة المرور"
              type="password"
              placeholder={editing ? "اتركها فارغة لعدم التغيير" : ""}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required={!editing}
              fullWidth
            />
            <TextField
              select
              label="الدور"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              fullWidth
            >
              {roleOptions.roles.map((r) => (
                <MenuItem key={r.name} value={r.name}>
                  {r.label}
                </MenuItem>
              ))}
            </TextField>
            {selectedRole && (
              <Box>
                <Box sx={{ fontSize: 13, color: "text.secondary", mb: 0.75 }}>صلاحيات هذا الدور:</Box>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                  {selectedRole.permissions.map((p) => (
                    <Chip key={p} size="small" variant="outlined" label={roleOptions.permissions[p] ?? p} />
                  ))}
                </Box>
              </Box>
            )}
            <TextField
              select
              label="القسم"
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              required={needsDepartment}
              helperText={needsDepartment ? "هذا الدور يطلب الأصناف لقسمه فقط" : ""}
              fullWidth
            >
              <MenuItem value="">بدون قسم</MenuItem>
              {departments.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </TextField>
            <FormControlLabel
              control={
                <Switch
                  checked={!!form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
              }
              label={form.is_active ? "الحساب فعال" : "الحساب موقوف (لا يمكنه تسجيل الدخول)"}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalOpen(false)}>إلغاء</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            حفظ
          </Button>
        </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
