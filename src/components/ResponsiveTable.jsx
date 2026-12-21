import { useState } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TablePagination from "@mui/material/TablePagination";
import Paper from "@mui/material/Paper";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import useIsMobile from "../hooks/useIsMobile";

function getValue(record, dataIndex) {
  if (dataIndex == null) return undefined;
  if (Array.isArray(dataIndex)) {
    return dataIndex.reduce((acc, key) => (acc == null ? acc : acc[key]), record);
  }
  return record[dataIndex];
}

export default function ResponsiveTable({
  columns,
  dataSource = [],
  rowKey = "id",
  loading,
  pagination = true,
  // Server-side paging: { page (0-based), total, rowsPerPage, onPageChange }.
  // When given, `dataSource` is already the current page and is shown as-is.
  serverPagination,
  emptyText = "لا توجد بيانات",
}) {
  const isMobile = useIsMobile();
  const [clientPage, setClientPage] = useState(0);

  const getKey = (record) =>
    typeof rowKey === "function" ? rowKey(record) : record[rowKey];

  const rowsPerPage = serverPagination?.rowsPerPage ?? 10;
  const count = serverPagination ? serverPagination.total : dataSource.length;
  const page = serverPagination ? serverPagination.page : clientPage;
  const setPage = serverPagination ? serverPagination.onPageChange : setClientPage;

  const showPagination = pagination !== false && count > rowsPerPage;
  const pageData =
    showPagination && !serverPagination
      ? dataSource.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
      : dataSource;

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  if (dataSource.length === 0) {
    return (
      <Box sx={{ py: 6, textAlign: "center" }}>
        <Typography color="text.secondary">{emptyText}</Typography>
      </Box>
    );
  }

  const paginationNode = showPagination && (
    <TablePagination
      component="div"
      count={count}
      page={page}
      onPageChange={(_, p) => setPage(p)}
      rowsPerPage={rowsPerPage}
      rowsPerPageOptions={[rowsPerPage]}
      labelDisplayedRows={({ from, to, count }) => `${from}–${to} من ${count}`}
    />
  );

  if (isMobile) {
    return (
      <Box>
        <Stack spacing={1.25}>
          {pageData.map((record) => (
            <Card key={getKey(record)} variant="outlined">
              <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
                <Stack spacing={0.75}>
                  {columns.map((col, idx) => {
                    const value = getValue(record, col.dataIndex);
                    const rendered = col.render ? col.render(value, record) : value;
                    if (rendered == null || rendered === "") return null;

                    if (!col.title) {
                      return (
                        <Box key={idx} sx={{ pt: 0.5 }}>
                          {rendered}
                        </Box>
                      );
                    }

                    return (
                      <Stack
                        key={idx}
                        direction="row"
                        spacing={1}
                        sx={{ justifyContent: "space-between", alignItems: "center" }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          {col.title}
                        </Typography>
                        <Typography variant="body2" fontWeight={500} component="div">
                          {rendered}
                        </Typography>
                      </Stack>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
        {paginationNode}
      </Box>
    );
  }

  return (
    <Paper variant="outlined">
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {columns.map((col, idx) => (
                <TableCell key={idx} sx={{ fontWeight: 600 }}>
                  {col.title}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {pageData.map((record) => (
              <TableRow key={getKey(record)} hover>
                {columns.map((col, idx) => {
                  const value = getValue(record, col.dataIndex);
                  const rendered = col.render ? col.render(value, record) : value;
                  return <TableCell key={idx}>{rendered}</TableCell>;
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {paginationNode}
    </Paper>
  );
}
