import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import { formatMoney } from "../utils/format";

export const emptyItemLine = { item_id: null, quantity: 1, unit_cost: "" };

/**
 * Editable list of { item_id, quantity, unit_cost? } lines.
 * With `withCost` it also edits unit_cost and shows the line and order totals.
 */
export default function ItemLinesEditor({ items, lines, onChange, withCost = false }) {
  const chosen = new Set(lines.map((l) => l.item_id).filter(Boolean));

  function update(index, patch) {
    onChange(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  const total = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unit_cost) || 0), 0);

  return (
    <Stack spacing={1.5}>
      {lines.map((line, index) => {
        const item = items.find((i) => i.id === line.item_id) ?? null;
        return (
          <Stack key={index} direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
            <Autocomplete
              options={items}
              getOptionLabel={(i) => i.name}
              // Each item once per document.
              getOptionDisabled={(i) => chosen.has(i.id) && i.id !== line.item_id}
              value={item}
              onChange={(_, value) =>
                update(index, {
                  item_id: value?.id ?? null,
                  ...(withCost && value && line.unit_cost === "" ? { unit_cost: Number(value.cost_price) || "" } : {}),
                })
              }
              renderInput={(params) => <TextField {...params} label="الصنف" required size="small" />}
              sx={{ flex: 3, minWidth: 200 }}
            />
            <TextField
              label={`الكمية${item?.unit ? ` (${item.unit})` : ""}`}
              type="number"
              size="small"
              value={line.quantity}
              onChange={(e) => update(index, { quantity: e.target.value === "" ? "" : Number(e.target.value) })}
              slotProps={{ htmlInput: { min: 1 } }}
              required
              sx={{ flex: 1, minWidth: 90 }}
            />
            {withCost && (
              <>
                <TextField
                  label="سعر الوحدة"
                  type="number"
                  size="small"
                  value={line.unit_cost}
                  onChange={(e) => update(index, { unit_cost: e.target.value === "" ? "" : Number(e.target.value) })}
                  slotProps={{ htmlInput: { min: 0, step: "any" } }}
                  required
                  sx={{ flex: 1, minWidth: 110 }}
                />
                <Typography variant="body2" sx={{ minWidth: 90, textAlign: "left" }}>
                  {formatMoney((Number(line.quantity) || 0) * (Number(line.unit_cost) || 0))}
                </Typography>
              </>
            )}
            <IconButton
              aria-label="حذف السطر"
              color="error"
              onClick={() => onChange(lines.filter((_, i) => i !== index))}
              disabled={lines.length === 1}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Stack>
        );
      })}
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Button startIcon={<AddIcon />} onClick={() => onChange([...lines, { ...emptyItemLine }])}>
          إضافة صنف
        </Button>
        {withCost && (
          <Typography fontWeight={700}>الإجمالي: {formatMoney(total)}</Typography>
        )}
      </Stack>
    </Stack>
  );
}
