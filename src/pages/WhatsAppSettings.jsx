import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import RefreshIcon from "@mui/icons-material/RefreshOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useNotify } from "../components/NotificationProvider";

const emptyForm = {
  api_version: "",
  phone_number_id: "",
  waba_id: "",
  app_id: "",
  verify_token: "",
  access_token: "",
};

export default function WhatsAppSettings() {
  const notify = useNotify();
  const [tab, setTab] = useState("settings");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [accessTokenPreview, setAccessTokenPreview] = useState(null);
  const [status, setStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(true);

  const [testTo, setTestTo] = useState("");
  const [testMessage, setTestMessage] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  const [templates, setTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templatesError, setTemplatesError] = useState(null);

  async function loadSettings() {
    setLoading(true);
    try {
      const { data } = await client.get("/whatsapp/settings");
      setForm({ ...emptyForm, ...data, access_token: "" });
      setAccessTokenPreview(data.access_token_preview);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadStatus() {
    setStatusLoading(true);
    try {
      const { data } = await client.get("/whatsapp/status");
      setStatus(data);
    } catch (err) {
      setStatus({ configured: false });
    } finally {
      setStatusLoading(false);
    }
  }

  async function loadTemplates() {
    setTemplatesLoading(true);
    setTemplatesError(null);
    try {
      const { data } = await client.get("/whatsapp/templates");
      setTemplates(data.data ?? []);
    } catch (err) {
      setTemplatesError(errorMessage(err));
    } finally {
      setTemplatesLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
    loadStatus();
    loadTemplates();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await client.put("/whatsapp/settings", form);
      notify.success("تم حفظ الإعدادات");
      await loadSettings();
      await loadStatus();
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function templateStatusColor(statusValue) {
    if (statusValue === "APPROVED") return "success";
    if (statusValue === "PENDING") return "warning";
    if (statusValue === "REJECTED") return "error";
    return "default";
  }

  const TEMPLATE_STATUS_LABEL = {
    APPROVED: "معتمد",
    PENDING: "قيد المراجعة",
    REJECTED: "مرفوض",
  };

  async function handleSendTest(e) {
    e.preventDefault();
    setSendingTest(true);
    try {
      await client.post("/whatsapp/send-message", { to: testTo, message: testMessage });
      notify.success("تم إرسال الرسالة");
      setTestMessage("");
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <Box sx={{ maxWidth: 640 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <WhatsAppIcon sx={{ color: "#25D366" }} />
        <Typography variant="h6" fontWeight={700}>
          إعدادات واتساب
        </Typography>
      </Stack>

      <Paper sx={{ p: 2.5, mb: 3 }}>
        {statusLoading ? (
          <Stack direction="row" spacing={1} alignItems="center">
            <CircularProgress size={18} />
            <Typography variant="body2" color="text.secondary">
              جاري التحقق من الاتصال...
            </Typography>
          </Stack>
        ) : status?.configured ? (
          status.reachable === false ? (
            <Alert severity="warning">البيانات محفوظة، لكن تعذر الاتصال بواتساب للتحقق منها.</Alert>
          ) : (
            <Stack spacing={1}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip size="small" color="success" label="متصل" />
                <Typography variant="body2" color="text.secondary">
                  {status.verified_name}
                </Typography>
              </Stack>
              <Typography variant="h6" dir="ltr" sx={{ textAlign: "right" }}>
                {status.display_phone_number}
              </Typography>
              {status.quality_rating && (
                <Typography variant="caption" color="text.secondary">
                  جودة الحساب: {status.quality_rating}
                </Typography>
              )}
            </Stack>
          )
        ) : (
          <Alert severity="info">لم يتم إعداد واتساب بعد. أدخل البيانات أدناه للبدء.</Alert>
        )}
      </Paper>

      <Paper sx={{ p: { xs: 1, sm: 2.5 } }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2.5 }}>
          <Tab value="settings" label="الإعدادات" />
          <Tab value="templates" label="القوالب" />
          <Tab value="test" label="رسالة تجريبية" />
        </Tabs>

        {tab === "settings" &&
          (loading ? (
            <Stack alignItems="center" sx={{ py: 3 }}>
              <CircularProgress size={24} />
            </Stack>
          ) : (
            <Box component="form" onSubmit={handleSubmit} sx={{ maxWidth: 480 }}>
              <Stack spacing={2}>
                <TextField
                  label="معرف رقم الهاتف (Phone Number ID)"
                  value={form.phone_number_id}
                  onChange={(e) => setForm({ ...form, phone_number_id: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="رمز الوصول (Access Token)"
                  type="password"
                  value={form.access_token}
                  onChange={(e) => setForm({ ...form, access_token: e.target.value })}
                  placeholder={accessTokenPreview ? accessTokenPreview : "غير محدد"}
                  helperText="اتركه فارغاً للإبقاء على الرمز الحالي"
                  fullWidth
                />
                <TextField
                  label="معرف حساب واتساب للأعمال (WABA ID)"
                  value={form.waba_id}
                  onChange={(e) => setForm({ ...form, waba_id: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="معرف التطبيق (App ID)"
                  value={form.app_id}
                  onChange={(e) => setForm({ ...form, app_id: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="إصدار الواجهة (API Version)"
                  value={form.api_version}
                  onChange={(e) => setForm({ ...form, api_version: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="رمز التحقق من الويب هوك (Verify Token)"
                  value={form.verify_token}
                  onChange={(e) => setForm({ ...form, verify_token: e.target.value })}
                  fullWidth
                />
                <Box>
                  <Button type="submit" variant="contained" disabled={saving}>
                    حفظ الإعدادات
                  </Button>
                </Box>
              </Stack>
            </Box>
          ))}

        {tab === "templates" && (
          <Box>
            <Stack direction="row" alignItems="center" justifyContent="flex-end" sx={{ mb: 1.5 }}>
              <IconButton size="small" onClick={loadTemplates} aria-label="تحديث القوالب">
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Stack>

            {templatesLoading ? (
              <Stack alignItems="center" sx={{ py: 2 }}>
                <CircularProgress size={22} />
              </Stack>
            ) : templatesError ? (
              <Alert severity="error">{templatesError}</Alert>
            ) : templates.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                لا توجد قوالب بعد
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>الاسم</TableCell>
                      <TableCell>الفئة</TableCell>
                      <TableCell>اللغة</TableCell>
                      <TableCell>الحالة</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {templates.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell sx={{ fontFamily: "monospace" }} dir="ltr">
                          {t.name}
                        </TableCell>
                        <TableCell>{t.category}</TableCell>
                        <TableCell dir="ltr">{t.language}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            color={templateStatusColor(t.status)}
                            label={TEMPLATE_STATUS_LABEL[t.status] ?? t.status}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        )}

        {tab === "test" &&
          (status?.configured ? (
            <Box component="form" onSubmit={handleSendTest} sx={{ maxWidth: 480 }}>
              <Stack spacing={2}>
                <TextField
                  label="رقم الهاتف (بالصيغة الدولية)"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="نص الرسالة"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  required
                  fullWidth
                  multiline
                  minRows={2}
                />
                <Box>
                  <Button type="submit" variant="outlined" disabled={sendingTest}>
                    إرسال
                  </Button>
                </Box>
              </Stack>
            </Box>
          ) : (
            <Alert severity="info">أكمل إعداد واتساب أولاً من تبويب الإعدادات.</Alert>
          ))}
      </Paper>
    </Box>
  );
}
