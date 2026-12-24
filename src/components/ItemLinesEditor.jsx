import { useRef, useState } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import { formatMoney } from "../utils/format";

export const emptyItemLine = { item_id: null, quantity: 1, unit_cost: "" };

const emptyDraft = { item_id: null, quantity: 1, unit_cost: "" };

/**
 * Editable list of { item_id, quantity, unit_cost? } lines.
 * With `withCost` it also edits unit_cost and shows the line and order totals.
 *
 * New lines are entered through a dedicated "add" row (item -> quantity -> [cost]),
 * committed with Enter, prepended to the list, and the item field re-focuses so the
 * user can keep adding without touching the mouse.
 */
export default function ItemLinesEditor({ items, lines, onChange, withCost = false }) {
  const chosen = new Set(lines.map((l) => l.item_id).filter(Boolean));
  const [draft, setDraft] = useState({ ...emptyDraft });
  const autocompleteInputRef = useRef(null);
  const quantityRef = useRef(null);
  const unitCostRef = useRef(null);

  function update(index, patch) {
    onChange(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  const draftItem = items.find((i) => i.id === draft.item_id) ?? null;

  function selectDraftItem(value) {
    setDraft((d) => ({
      ...d,
      item_id: value?.id ?? null,
      ...(withCost && value && d.unit_cost === "" ? { unit_cost: Number(value.cost_price) || "" } : {}),
    }));
    if (value) {
      requestAnimationFrame(() => {
        quantityRef.current?.focus();
        quantityRef.current?.select();
      });
    }
  }

  function commitDraft() {
    if (!draft.item_id || !draft.quantity) return;
    onChange([{ ...draft }, ...lines]);
    setDraft({ ...emptyDraft });
    requestAnimationFrame(() => autocompleteInputRef.current?.focus());
  }

  const total = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unit_cost) || 0), 0);

  return (
    <Stack spacing={1.5}>
      <Stack
        direction="row"
        dir="ltr"
        spacing={1}
        alignItems="center"
        sx={{ position: "sticky", top: 0, zIndex: 1, bgcolor: "background.paper", py: 0.5 }}
      >
        <Autocomplete
          options={items}
          getOptionLabel={(i) => i.name}
          getOptionDisabled={(i) => chosen.has(i.id)}
          value={draftItem}
          onChange={(_, value) => selectDraftItem(value)}
          renderInput={(params) => (
            <TextField {...params} label="الصنف" size="small" autoFocus inputRef={autocompleteInputRef} />
          )}
          slotProps={{ popper: { dir: "ltr" }, paper: { dir: "ltr" } }}
          dir="ltr"
          sx={{ flex: 3, minWidth: 200, marginInlineEnd: 1.5 }}
        />
        <TextField
          label={`الكمية${draftItem?.unit ? ` (${draftItem.unit})` : ""}`}
          type="number"
          size="small"
          inputRef={quantityRef}
          value={draft.quantity}
          onChange={(e) => setDraft((d) => ({ ...d, quantity: e.target.value === "" ? "" : Number(e.target.value) }))}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (withCost) {
                unitCostRef.current?.focus();
                unitCostRef.current?.select();
              } else {
                commitDraft();
              }
            }
          }}
          slotProps={{ htmlInput: { min: 1 } }}
          sx={{ flex: 1, minWidth: 90 }}
        />
        {withCost && (
          <TextField
            label="سعر الوحدة"
            type="number"
            size="small"
            inputRef={unitCostRef}
            value={draft.unit_cost}
            onChange={(e) => setDraft((d) => ({ ...d, unit_cost: e.target.value === "" ? "" : Number(e.target.value) }))}
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitDraft();
              }
            }}
            slotProps={{ htmlInput: { min: 0, step: "any" } }}
            sx={{ flex: 1, minWidth: 110 }}
          />
        )}
        <IconButton aria-label="إضافة الصنف" color="primary" onClick={commitDraft} disabled={!draft.item_id}>
          <AddIcon fontSize="small" />
        </IconButton>
        {withCost && (
          <Typography fontWeight={700} sx={{ flexShrink: 0 }}>
            الإجمالي: {formatMoney(total)}
          </Typography>
        )}
      </Stack>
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
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Stack>
        );
      })}
    </Stack>
  );
}
