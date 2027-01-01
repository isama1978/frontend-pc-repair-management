import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  Chip,
  CircularProgress,
  Container,
  Grid,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useAppSelector } from "../../../app/hooks";
import { uiDictionaries } from "../../../config/i18nDictionaries";
import { useErrorMessage } from "../../../config/useErrorMessage";
import { useGetOrdersQuery } from "../api/workOrdersApi";
import { ORDER_STATUSES } from "../domain/orderRules";
import type { OrderStatus } from "../types";

const PAGE_SIZE = 20;

// Colores semánticos para los estados de la orden
const statusColors: Record<
  OrderStatus,
  "default" | "primary" | "secondary" | "success" | "error" | "warning"
> = {
  RECIBIDO: "default",
  DIAGNOSTICANDO: "primary",
  PRESUPUESTADO: "primary",
  ESPERANDO_REPUESTO: "warning",
  REPARANDO: "primary",
  TESTEANDO: "primary",
  LISTO: "success",
  ENTREGADO: "secondary",
  CANCELADO: "error",
};

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const language = useAppSelector((state) => state.ui.language);
  const t = uiDictionaries[language].orders;
  const errorMessage = useErrorMessage();
  const role = useAppSelector((state) => state.auth.user?.role);

  const [viewMode, setViewMode] = useState<"all" | "mine">(
    role === "ADMIN" ? "all" : "mine",
  );
  const [status, setStatus] = useState<OrderStatus | "">("");
  // La API busca el valor exacto: se consulta al enviar, no con cada tecla.
  const [draft, setDraft] = useState({ dni: "", serialNumber: "" });
  const [search, setSearch] = useState(draft);
  const [page, setPage] = useState(1);

  const { data, error, isLoading, isFetching, refetch } = useGetOrdersQuery({
    page,
    limit: PAGE_SIZE,
    technicianId: viewMode === "mine" ? "me" : undefined,
    status: status || undefined,
    ...search,
  });

  const changeViewMode = (mode: "all" | "mine") => {
    setViewMode(mode);
    setPage(1);
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setSearch({
      dni: draft.dni.trim(),
      serialNumber: draft.serialNumber.trim(),
    });
    setPage(1);
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ my: 4 }}>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 4,
            gap: 2,
          }}
        >
          <Typography variant="h4" component="h1" sx={{ fontWeight: "bold" }}>
            {viewMode === "all" ? t.allOrdersTitle : t.myOrdersTitle}
          </Typography>

          <ButtonGroup>
            <Button
              variant={viewMode === "all" ? "contained" : "outlined"}
              aria-pressed={viewMode === "all"}
              onClick={() => changeViewMode("all")}
            >
              {t.viewAllBtn}
            </Button>
            <Button
              variant={viewMode === "mine" ? "contained" : "outlined"}
              aria-pressed={viewMode === "mine"}
              onClick={() => changeViewMode("mine")}
            >
              {t.viewMineBtn}
            </Button>
          </ButtonGroup>
        </Box>

        <Paper
          component="form"
          onSubmit={submitSearch}
          elevation={2}
          sx={{ p: 3, mb: 4 }}
        >
          <Grid container spacing={2} sx={{ alignItems: "center" }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                select
                fullWidth
                id="status"
                label={t.filterStatusLabel}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as OrderStatus | "");
                  setPage(1);
                }}
                slotProps={{
                  select: { displayEmpty: true },
                  inputLabel: { shrink: true },
                }}
              >
                <MenuItem value="">{t.statusAll}</MenuItem>
                {ORDER_STATUSES.map((value) => (
                  <MenuItem key={value} value={value}>
                    {t.status[value]}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                fullWidth
                id="dni"
                label={t.searchDniLabel}
                value={draft.dni}
                onChange={(e) => setDraft({ ...draft, dni: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                fullWidth
                id="serialNumber"
                label={t.searchSerialLabel}
                value={draft.serialNumber}
                onChange={(e) =>
                  setDraft({ ...draft, serialNumber: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Button type="submit" variant="outlined" fullWidth>
                {t.searchBtn}
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
            action={
              <Button color="inherit" onClick={() => void refetch()}>
                {t.retryBtn}
              </Button>
            }
          >
            {errorMessage(error)}
          </Alert>
        )}

        {isLoading && (
          <Box sx={{ display: "flex", justifyContent: "center", my: 5 }}>
            <CircularProgress />
          </Box>
        )}

        {data && !error && (
          <Paper elevation={3}>
            <TableContainer aria-busy={isFetching} sx={{ opacity: isFetching ? 0.6 : 1 }}>
              <Table sx={{ minWidth: 650 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>{t.thFolio}</TableCell>
                    <TableCell>{t.thEquipment}</TableCell>
                    <TableCell>{t.thFailure}</TableCell>
                    <TableCell>{t.thStatus}</TableCell>
                    <TableCell align="right">{t.thTotal}</TableCell>
                    <TableCell align="center">{t.thActions}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                        {t.noOrdersFound}
                      </TableCell>
                    </TableRow>
                  )}
                  {data.items.map((order) => (
                    <TableRow key={order.id} hover>
                      <TableCell component="th" scope="row">
                        {order.folio}
                      </TableCell>
                      <TableCell>
                        {[order.equipmentType, order.brand, order.model]
                          .filter(Boolean)
                          .join(" ")}
                        {order.serialNumber && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block" }}
                          >
                            S/N: {order.serialNumber}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell
                        sx={{
                          maxWidth: 250,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {order.reportedFailure}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={t.status[order.status]}
                          color={statusColors[order.status]}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        ${order.totalAmount}
                      </TableCell>
                      <TableCell align="center">
                        <Button
                          variant="outlined"
                          size="small"
                          onClick={() => navigate(`/orders/${order.id}`)}
                        >
                          {t.viewDetailsBtn}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={data.total}
              page={page - 1}
              rowsPerPage={PAGE_SIZE}
              rowsPerPageOptions={[]}
              onPageChange={(_event, zeroBasedPage) => setPage(zeroBasedPage + 1)}
              labelDisplayedRows={({ from, to, count }) =>
                `${from}–${to} ${t.rangeOf} ${count}`
              }
              getItemAriaLabel={(type) =>
                type === "previous" ? t.previousPage : t.nextPage
              }
            />
          </Paper>
        )}
      </Box>
    </Container>
  );
};
