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
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../components/NotificationProvider";
import ResponsiveTable from "../components/ResponsiveTable";

const emptyForm = { name: "", location: "", manager_phone: "", is_active: true };

export default function Warehouses() {
  const { can } = useAuth();
  const canManage = can("warehouses.manage");
  const notify = useNotify();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get("/warehouses");
      setData(data.data ?? data);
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

  function openEdit(record) {
    setEditing(record);
    setForm({ ...emptyForm, ...record });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await client.put(`/warehouses/${editing.id}`, form);
        notify.success("تم التعديل");
      } else {
        await client.post("/warehouses", form);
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
    { title: "الموقع", dataIndex: "location" },
    {
      title: "الحالة",
      dataIndex: "is_active",
      render: (v) => (
        <Chip size="small" label={v ? "فعال" : "غير فعال"} color={v ? "success" : "default"} />
      ),
    },
    ...(canManage
      ? [
          {
            title: "إجراءات",
            render: (_, record) => (
              <IconButton size="small" onClick={() => openEdit(record)} aria-label={`تعديل ${record.name}`}>
                <EditIcon fontSize="small" />
              </IconButton>
            ),
          },
        ]
      : []),
  ];

  return (
    <Box>
      <ResponsiveTable rowKey="id" dataSource={data} columns={columns} loading={loading} />

      {canManage && (
        <Fab
          color="primary"
          onClick={openCreate}
          aria-label="إضافة مخزن"
          sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
        >
          <AddIcon />
        </Fab>
      )}

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>{editing ? "تعديل مخزن" : "إضافة مخزن"}</DialogTitle>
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
              label="الموقع"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              fullWidth
            />
            <TextField
              label="رقم واتساب مدير المخزن"
              value={form.manager_phone}
              onChange={(e) => setForm({ ...form, manager_phone: e.target.value })}
              helperText="يُستخدم لإشعار مدير المخزن بطلبات الأقسام الجديدة"
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
              }
              label="فعال"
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
