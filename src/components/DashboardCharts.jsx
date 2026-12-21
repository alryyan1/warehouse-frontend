import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Skeleton from "@mui/material/Skeleton";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  LabelList,
} from "recharts";

// Reference palette (see dataviz skill): sequential blue, diverging blue<->red.
const COLOR_BLUE = "#257de0";
const COLOR_RED = "#ec4647";
const COLOR_GRID = "#e7e7e7";
const COLOR_BASELINE = "#c2c2c2";
const COLOR_TEXT_SECONDARY = "#666666";

function compactNumber(value) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return `${value}`;
}

function ChartCard({ title, loading, height = 280, children }) {
  return (
    <Card variant="outlined" sx={{ height: "100%" }}>
      <CardContent>
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
          {title}
        </Typography>
        {loading ? (
          <Skeleton variant="rounded" width="100%" height={height} />
        ) : (
          // Recharts assumes an LTR coordinate system; under the app's ambient RTL
          // direction, SVG text-anchor keywords flip and axis labels render reversed.
          <Box dir="ltr" sx={{ width: "100%", height }}>
            {children}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const inValue = payload.find((p) => p.dataKey === "in")?.value ?? 0;
  const outValue = Math.abs(payload.find((p) => p.dataKey === "out")?.value ?? 0);
  return (
    <Box
      sx={{
        bgcolor: "background.paper",
        border: "1px solid rgba(0,0,0,0.1)",
        borderRadius: 1,
        p: 1,
        boxShadow: 1,
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 0.5 }}>
        <Box sx={{ width: 14, height: 2, bgcolor: COLOR_BLUE }} />
        <Typography variant="body2" fontWeight={700}>
          {inValue}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          وارد
        </Typography>
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        <Box sx={{ width: 14, height: 2, bgcolor: COLOR_RED }} />
        <Typography variant="body2" fontWeight={700}>
          {outValue}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          صادر
        </Typography>
      </Box>
    </Box>
  );
}

export function MovementsTrendChart({ data, loading }) {
  const chartData = (data ?? []).map((row) => ({
    ...row,
    out: -row.out,
    dateLabel: new Date(row.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
  }));

  return (
    <ChartCard title="حركة المخزون (آخر 14 يومًا)" loading={loading}>
      <ResponsiveContainer>
        <BarChart data={chartData} barGap={2}>
          <CartesianGrid vertical={false} stroke={COLOR_GRID} />
          <XAxis
            dataKey="dateLabel"
            tick={{ fill: COLOR_TEXT_SECONDARY, fontSize: 12 }}
            axisLine={{ stroke: COLOR_BASELINE }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: COLOR_TEXT_SECONDARY, fontSize: 12 }}
            tickFormatter={(v) => compactNumber(Math.abs(v))}
            axisLine={false}
            tickLine={false}
          />
          <ReferenceLine y={0} stroke={COLOR_BASELINE} />
          <Tooltip content={<TrendTooltip />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
          <Bar dataKey="in" name="وارد" fill={COLOR_BLUE} radius={[4, 4, 0, 0]} maxBarSize={24} />
          <Bar dataKey="out" name="صادر" fill={COLOR_RED} radius={[0, 0, 4, 4]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
      <Box sx={{ display: "flex", gap: 2, mt: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: COLOR_BLUE }} />
          <Typography variant="caption" color="text.secondary">
            وارد
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: COLOR_RED }} />
          <Typography variant="caption" color="text.secondary">
            صادر
          </Typography>
        </Box>
      </Box>
    </ChartCard>
  );
}

function SingleValueTooltip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  const point = payload[0];
  return (
    <Box
      sx={{
        bgcolor: "background.paper",
        border: "1px solid rgba(0,0,0,0.1)",
        borderRadius: 1,
        p: 1,
        boxShadow: 1,
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {point.payload.name ?? point.payload.warehouse}
      </Typography>
      <Typography variant="body2" fontWeight={700}>
        {point.value.toLocaleString("en-US")} {unit}
      </Typography>
    </Box>
  );
}

function truncate(text, max) {
  if (!text || text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

// Drop a trailing "(English translation)" and truncate, so the axis label stays
// single-direction text instead of mixing Arabic/Latin (which renders garbled in SVG).
function shortenItemName(name) {
  const withoutParenthetical = (name ?? "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  return truncate(withoutParenthetical || name, 18);
}

export function TopItemsChart({ data, loading }) {
  const chartData = [...(data ?? [])]
    .reverse()
    .map((row) => ({ ...row, shortName: shortenItemName(row.name) }));
  return (
    <ChartCard title="الأصناف الأكثر صرفًا (آخر 30 يومًا)" loading={loading}>
      <ResponsiveContainer>
        <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 32, top: 8, bottom: 8 }}>
          <CartesianGrid horizontal={false} stroke={COLOR_GRID} />
          <XAxis
            type="number"
            tick={{ fill: COLOR_TEXT_SECONDARY, fontSize: 12 }}
            tickFormatter={compactNumber}
            axisLine={{ stroke: COLOR_BASELINE }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="shortName"
            width={150}
            tick={{ fill: COLOR_TEXT_SECONDARY, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <Tooltip content={<SingleValueTooltip unit="وحدة" />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
          <Bar dataKey="quantity" fill={COLOR_BLUE} radius={[0, 4, 4, 0]} maxBarSize={20}>
            <LabelList dataKey="quantity" position="right" style={{ fill: COLOR_TEXT_SECONDARY, fontSize: 12 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function StockValueChart({ data, loading }) {
  return (
    <ChartCard title="قيمة المخزون حسب المخزن" loading={loading}>
      <ResponsiveContainer>
        <BarChart data={data ?? []}>
          <CartesianGrid vertical={false} stroke={COLOR_GRID} />
          <XAxis
            dataKey="warehouse"
            tick={{ fill: COLOR_TEXT_SECONDARY, fontSize: 12 }}
            axisLine={{ stroke: COLOR_BASELINE }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: COLOR_TEXT_SECONDARY, fontSize: 12 }}
            tickFormatter={compactNumber}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<SingleValueTooltip unit="" />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
          <Bar dataKey="value" fill={COLOR_BLUE} radius={[4, 4, 0, 0]} maxBarSize={48}>
            <LabelList
              dataKey="value"
              position="top"
              formatter={compactNumber}
              style={{ fill: COLOR_TEXT_SECONDARY, fontSize: 12 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
