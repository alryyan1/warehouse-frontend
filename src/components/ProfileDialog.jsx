import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useNotify } from "./NotificationProvider";
import { useAuth } from "../context/AuthContext";

const emptyForm = { name: "", current_password: "", password: "", password_confirmation: "" };

export default function ProfileDialog({ open, onClose }) {
  const notify = useNotify();
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ ...emptyForm, name: user?.name ?? "" });
    }
  }, [open, user]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.password && form.password !== form.password_confirmation) {
      notify.error("كلمة المرور الجديدة وتأكيدها غير متطابقين");
      return;
    }

    setSaving(true);
    try {
      const payload = { name: form.name };
      if (form.password) {
        payload.current_password = form.current_password;
        payload.password = form.password;
      }
      const { data } = await client.put("/profile", payload);
      updateUser(data);
      notify.success("تم تحديث الملف الشخصي");
      onClose();
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>الملف الشخصي</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="اسم المستخدم" value={user?.username ?? ""} fullWidth disabled />
            <TextField
              label="الاسم"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              fullWidth
            />
            <Divider />
            <Typography variant="caption" color="text.secondary">
              لتغيير كلمة المرور، املأ الحقول التالية
            </Typography>
            <TextField
              label="كلمة المرور الحالية"
              type="password"
              value={form.current_password}
              onChange={(e) => setForm({ ...form, current_password: e.target.value })}
              fullWidth
            />
            <TextField
              label="كلمة المرور الجديدة"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              fullWidth
            />
            <TextField
              label="تأكيد كلمة المرور الجديدة"
              type="password"
              value={form.password_confirmation}
              onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>إلغاء</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            حفظ
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
