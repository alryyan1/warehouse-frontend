import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Autocomplete from "@mui/material/Autocomplete";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import client from "../api/client";
import errorMessage from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../components/NotificationProvider";
import ResponsiveTable from "../components/ResponsiveTable";
import { formatMoney } from "../utils/format";

const COMMON_UNITS = [
  "قطعة",
  "علبة",
  "كرتون",
  "كيس",
  "شوال",
  "صندوق",
  "دستة",
  "رول",
  "زجاجة",
  "كجم",
  "جرام",
  "لتر",
  "مللي",
];

const emptyForm = {
  barcode: "",
  category_id: "",
  name: "",
  unit: "",
  purchase_unit: "",
  units_per_purchase_unit: 1,
  cost_price: 0,
};

export default function Items() {
  const { can } = useAuth();
  const canManage = can("items.manage");
  const notify = useNotify();
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);

  const unitOptions = useMemo(() => {
    const set = new Set(COMMON_UNITS);
    data.forEach((item) => {
      if (item.unit) set.add(item.unit);
      if (item.purchase_unit) set.add(item.purchase_unit);
    });
    return Array.from(set);
  }, [data]);

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get("/items");
      setData(data.data ?? data);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    client.get("/categories").then(({ data }) => setCategories(data.data ?? data));
  }, []);

  useEffect(() => {
    if (!canManage) return;
    function handleKeyDown(e) {
      if (e.key !== "+" || modalOpen) return;
      const tag = e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable) return;
      e.preventDefault();
      openCreate();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canManage, modalOpen]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(record) {
    setEditing(record);
    setForm({
      ...emptyForm,
      ...record,
      category_id: record.category_id ?? "",
      barcode: record.barcode ?? "",
      purchase_unit: record.purchase_unit ?? "",
    });
    setModalOpen(true);
  }

  function openCategoryModal() {
    setNewCategoryName("");
    setCategoryModalOpen(true);
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    if (savingCategory || !newCategoryName.trim()) return;
    setSavingCategory(true);
    try {
      const { data } = await client.post("/categories", {
        name: newCategoryName.trim(),
        is_active: true,
      });
      const created = data.data ?? data;
      setCategories((prev) => [...prev, created]);
      setForm((prev) => ({ ...prev, category_id: created.id }));
      notify.success("تم إضافة الفئة");
      setCategoryModalOpen(false);
    } catch (err) {
      notify.error(errorMessage(err));
    } finally {
      setSavingCategory(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: form.category_id || null,
        barcode: form.barcode || null,
        purchase_unit: form.purchase_unit || null,
      };
      if (editing) {
        await client.put(`/items/${editing.id}`, payload);
        notify.success("تم التعديل");
      } else {
        await client.post("/items", payload);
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
    { title: "الرقم", dataIndex: "id" },
    { title: "الباركود", dataIndex: "barcode", render: (v) => v || "—" },
    { title: "الاسم", dataIndex: "name" },
    { title: "الفئة", dataIndex: ["category", "name"], render: (v) => v || "—" },
    { title: "وحدة التخزين", dataIndex: "unit" },
    {
      title: "وحدة الشراء",
      render: (_, record) =>
        record.purchase_unit ? `${record.purchase_unit} (×${record.units_per_purchase_unit})` : "—",
    },
    // Price and balance are not sent to users without stocks.view (e.g. department staff).
    ...(can("stocks.view")
      ? [
          { title: "آخر سعر شراء", dataIndex: "cost_price", render: (v) => formatMoney(v) },
          { title: "الرصيد الكلي", dataIndex: "quantity_on_hand", render: (v) => v ?? 0 },
        ]
      : []),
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

  const filteredData = data.filter((item) => {
    if (categoryFilter !== "all" && String(item.category_id ?? "") !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const haystack = `${item.barcode ?? ""} ${item.name}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ mb: 2 }}
        alignItems={{ xs: "stretch", sm: "center" }}
      >
        <TextField
          size="small"
          label="بحث"
          placeholder="ابحث بالاسم أو الباركود"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ flexGrow: 1, maxWidth: { sm: 320 } }}
        />
        <TextField
          select
          size="small"
          label="الفئة"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="all">كل الفئات</MenuItem>
          {categories.map((c) => (
            <MenuItem key={c.id} value={String(c.id)}>
              {c.name}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <ResponsiveTable rowKey="id" dataSource={filteredData} columns={columns} loading={loading} />

      {canManage && (
        <Fab
          color="primary"
          onClick={openCreate}
          aria-label="إضافة صنف"
          sx={{ position: "fixed", bottom: { xs: 88, md: 32 }, right: 32 }}
        >
          <AddIcon />
        </Fab>
      )}

      <Dialog
        open={modalOpen}
        onClose={() => {
          if (saving) return;
          setModalOpen(false);
        }}
        fullWidth
        maxWidth="xs"
      >
        <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>{editing ? "تعديل صنف" : "إضافة صنف"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="الاسم"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              fullWidth
            />
            <Stack direction="row" spacing={1} alignItems="flex-start">
              <TextField
                select
                label="الفئة"
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                fullWidth
              >
                <MenuItem value="">بدون فئة</MenuItem>
                {categories.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>
              <IconButton
                onClick={openCategoryModal}
                aria-label="إضافة فئة جديدة"
                sx={{ mt: 0.5 }}
              >
                <AddIcon />
              </IconButton>
            </Stack>
            <Autocomplete
              freeSolo
              options={unitOptions}
              value={form.unit}
              onChange={(_, value) => setForm({ ...form, unit: value || "" })}
              onInputChange={(_, value) => setForm({ ...form, unit: value })}
              renderInput={(params) => (
                <TextField {...params} label="وحدة التخزين" placeholder="قطعة / كجم" required fullWidth />
              )}
            />
            <Stack direction="row" spacing={1.5}>
              <Autocomplete
                freeSolo
                options={unitOptions}
                value={form.purchase_unit}
                onChange={(_, value) => setForm({ ...form, purchase_unit: value || "" })}
                onInputChange={(_, value) => setForm({ ...form, purchase_unit: value })}
                sx={{ flex: 2 }}
                renderInput={(params) => (
                  <TextField {...params} label="وحدة الشراء (اختياري)" placeholder="كرتون" />
                )}
              />
              <TextField
                label="عدد وحدات التخزين فيها"
                type="number"
                value={form.units_per_purchase_unit}
                onChange={(e) =>
                  setForm({ ...form, units_per_purchase_unit: Number(e.target.value) })
                }
                slotProps={{ htmlInput: { min: 1 } }}
                sx={{ flex: 1 }}
              />
            </Stack>
            <TextField
              label="الباركود"
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalOpen(false)} disabled={saving}>إلغاء</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            حفظ
          </Button>
        </DialogActions>
        </Box>
      </Dialog>

      <Dialog
        open={categoryModalOpen}
        onClose={() => {
          if (savingCategory) return;
          setCategoryModalOpen(false);
        }}
        fullWidth
        maxWidth="xs"
      >
        <Box component="form" onSubmit={handleCreateCategory}>
          <DialogTitle>إضافة فئة جديدة</DialogTitle>
          <DialogContent>
            <TextField
              label="الاسم"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              autoFocus
              required
              fullWidth
              sx={{ mt: 1 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCategoryModalOpen(false)} disabled={savingCategory}>
              إلغاء
            </Button>
            <Button type="submit" variant="contained" disabled={savingCategory}>
              حفظ
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
