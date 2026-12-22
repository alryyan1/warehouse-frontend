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
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../components/NotificationProvider";
import { useConfirm } from "../components/ConfirmProvider";
import ResponsiveTable from "../components/ResponsiveTable";

const emptyForm = { name: "", phone: "", address: "", notes: "", is_active: true };

export default function Suppliers() {
  const { can } = useAuth();
  const canManage = can("suppliers.manage");
  const notify = useNotify();
  const confirm = useConfirm();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get("/suppliers");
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

  async function handleDelete(record) {
    const ok = await confirm({ title: "تأكيد الحذف؟", description: `سيتم حذف "${record.name}"` });
    if (!ok) return;
    try {
      await client.delete(`/suppliers/${record.id}`);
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
      if (editing) {
        await client.put(`/suppliers/${editing.id}`, form);
        notify.success("تم التعديل");
      } else {
        await client.post("/suppliers", form);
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
    { title: "الهاتف", dataIndex: "phone" },
    { title: "العنوان", dataIndex: "address" },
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
        ]
      : []),
  ];

  const filteredData = data.filter((s) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    const haystack = `${s.name ?? ""} ${s.phone ?? ""}`.toLowerCase();
    return haystack.includes(q);
  });

  return (
    <Box>
      <TextField
        size="small"
        label="بحث"
        placeholder="ابحث بالاسم أو رقم الهاتف"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 2, width: "100%", maxWidth: 320 }}
      />
      <ResponsiveTable rowKey="id" dataSource={filteredData} columns={columns} loading={loading} />

      {canManage && (
        <Fab
          color="primary"
          onClick={openCreate}
          aria-label="إضافة مورد"
          sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
        >
          <AddIcon />
        </Fab>
      )}

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>{editing ? "تعديل مورد" : "إضافة مورد"}</DialogTitle>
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
                label="رقم الهاتف"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                fullWidth
              />
              <TextField
                label="العنوان"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                fullWidth
              />
              <TextField
                label="ملاحظات"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                multiline
                rows={2}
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
