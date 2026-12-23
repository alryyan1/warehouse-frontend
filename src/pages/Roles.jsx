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
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import LockIcon from "@mui/icons-material/LockOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../components/NotificationProvider";
import { useConfirm } from "../components/ConfirmProvider";
import ResponsiveTable from "../components/ResponsiveTable";

const emptyForm = { label: "", permissions: [] };

export default function Roles() {
  const { user, updateUser } = useAuth();
  const notify = useNotify();
  const confirm = useConfirm();
  const [roles, setRoles] = useState([]);
  const [groups, setGroups] = useState([]);
  const [totalPermissions, setTotalPermissions] = useState(0);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get("/roles");
      setRoles(data.roles);
      setGroups(data.permission_groups);
      setTotalPermissions(Object.keys(data.permissions).length);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(role) {
    setEditing(role);
    setForm({ label: role.label, permissions: role.permissions });
    setModalOpen(true);
  }

  async function handleDelete(role) {
    const ok = await confirm({ title: "تأكيد الحذف؟", description: `سيتم حذف دور "${role.label}"` });
    if (!ok) return;
    try {
      await client.delete(`/roles/${role.id}`);
      notify.success("تم الحذف");
      load();
    } catch (err) {
      notify.error(errorMessage(err));
    }
  }

  function toggle(names, checked) {
    setForm((f) => ({
      ...f,
      permissions: checked
        ? [...new Set([...f.permissions, ...names])]
        : f.permissions.filter((p) => !names.includes(p)),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await client.put(`/roles/${editing.id}`, form);
        notify.success("تم التعديل");
      } else {
        await client.post("/roles", form);
        notify.success("تمت الإضافة");
      }
      setModalOpen(false);
      load();
      // Editing your own role changes what you can do; refresh it without a reload.
      if (editing?.name === user?.role) {
        client.get("/user").then(({ data }) => updateUser(data));
      }
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      title: "الدور",
      dataIndex: "label",
      render: (v, role) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <span>{v}</span>
          {role.is_system && (
            <Tooltip title="يملك كل الصلاحيات دائمًا ولا يمكن تعديله">
              <LockIcon fontSize="small" color="action" />
            </Tooltip>
          )}
        </Stack>
      ),
    },
    {
      title: "الصلاحيات",
      dataIndex: "permissions",
      render: (v, role) => (role.is_system ? "كل الصلاحيات" : `${v.length} من ${totalPermissions}`),
    },
    { title: "المستخدمون", dataIndex: "users_count" },
    {
      title: "إجراءات",
      render: (_, role) =>
        role.is_system ? (
          "—"
        ) : (
          <Stack direction="row" spacing={0.5}>
            <IconButton size="small" onClick={() => openEdit(role)} aria-label={`تعديل ${role.label}`}>
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              color="error"
              onClick={() => handleDelete(role)}
              aria-label={`حذف ${role.label}`}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Stack>
        ),
    },
  ];

  return (
    <Box>
      <ResponsiveTable rowKey="id" dataSource={roles} columns={columns} loading={loading} />

      <Fab
        color="primary"
        onClick={openCreate}
        aria-label="إضافة دور"
        sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
      >
        <AddIcon />
      </Fab>

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="md">
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>{editing ? "تعديل دور" : "إضافة دور"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="اسم الدور"
                placeholder="مثال: مشرف المختبر"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                required
                fullWidth
              />
              <Typography variant="body2" color="text.secondary">
                الصلاحيات المحددة: {form.permissions.length} من {totalPermissions}
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 1.5,
                }}
              >
                {groups.map((group) => {
                  const names = group.permissions.map((p) => p.name);
                  const selected = names.filter((n) => form.permissions.includes(n)).length;
                  return (
                    <Paper key={group.label} variant="outlined" sx={{ p: 1.5 }}>
                      <FormControlLabel
                        label={<Typography fontWeight={700}>{group.label}</Typography>}
                        control={
                          <Checkbox
                            checked={selected === names.length}
                            indeterminate={selected > 0 && selected < names.length}
                            onChange={(e) => toggle(names, e.target.checked)}
                          />
                        }
                      />
                      <Stack sx={{ pl: 3 }}>
                        {group.permissions.map((p) => (
                          <FormControlLabel
                            key={p.name}
                            label={p.label}
                            control={
                              <Checkbox
                                size="small"
                                checked={form.permissions.includes(p.name)}
                                onChange={(e) => toggle([p.name], e.target.checked)}
                              />
                            }
                          />
                        ))}
                      </Stack>
                    </Paper>
                  );
                })}
              </Box>
              {editing && editing.users_count > 0 && (
                <Chip
                  color="warning"
                  variant="outlined"
                  label={`التعديل يطبَّق فورًا على ${editing.users_count} مستخدم`}
                  sx={{ alignSelf: "flex-start" }}
                />
              )}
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
