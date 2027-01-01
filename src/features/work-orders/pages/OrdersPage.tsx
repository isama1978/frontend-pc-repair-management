import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Grid,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useAppSelector } from "../../../app/hooks";
import { DataState } from "../../../components/Feedback/DataState";
import { PageHeader } from "../../../components/Page/PageHeader";
import { Pagination } from "../../../components/Page/Pagination";
import { useTranslation } from "../../../i18n/useTranslation";
import { useFormat } from "../../../utils/useFormat";
import { useGetOrdersQuery } from "../api/workOrdersApi";
import { OrderStatusCell } from "../components/OrderProgress";
import { ORDER_STATUSES } from "../domain/orderRules";
import type { OrderStatus } from "../types";

const PAGE_SIZE = 20;

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslation("orders");
  const format = useFormat();
  const role = useAppSelector((state) => state.auth.user?.role);

  const [viewMode, setViewMode] = useState<"all" | "mine">(
    role === "ADMIN" ? "all" : "mine",
  );
  const [status, setStatus] = useState<OrderStatus | "">("");
  // La API busca el valor exacto: se consulta al enviar, no con cada tecla.
  const [draft, setDraft] = useState({ dni: "", serialNumber: "" });
  const [search, setSearch] = useState(draft);
  const [page, setPage] = useState(1);

  const query = useGetOrdersQuery({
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
    <>
      <PageHeader
        title={viewMode === "all" ? t.allOrdersTitle : t.myOrdersTitle}
        actions={
          <ToggleButtonGroup
            exclusive
            value={viewMode}
            onChange={(_event, mode: "all" | "mine" | null) => {
              if (mode) changeViewMode(mode);
            }}
          >
            <ToggleButton value="all">{t.viewAllBtn}</ToggleButton>
            <ToggleButton value="mine">{t.viewMineBtn}</ToggleButton>
          </ToggleButtonGroup>
        }
      />

      <Box component="form" onSubmit={submitSearch} sx={{ mb: 5 }}>
        <Grid container spacing={3} sx={{ alignItems: "flex-end" }}>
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
      </Box>

      <DataState
        query={query}
        isEmpty={(data) => data.items.length === 0}
        empty={t.noOrdersFound}
      >
        {(data) => (
          <>
            <TableContainer
              aria-busy={query.isFetching}
              sx={{ opacity: query.isFetching ? 0.6 : 1 }}
            >
              <Table sx={{ minWidth: 960 }}>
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
                  {data.items.map((order) => (
                    <TableRow key={order.id} hover>
                      <TableCell component="th" scope="row">
                        <Typography
                          variant="folio"
                          sx={{ color: "brand.accent" }}
                        >
                          {order.folio}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {[order.equipmentType, order.brand, order.model]
                          .filter(Boolean)
                          .join(" ")}
                        {order.serialNumber && (
                          <Typography
                            variant="caption"
                            color="textSecondary"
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
                        <OrderStatusCell status={order.status} />
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        {format.money(order.totalAmount)}
                      </TableCell>
                      <TableCell align="center">
                        <Button onClick={() => navigate(`/orders/${order.id}`)}>
                          {t.viewDetailsBtn}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Pagination
              page={data.page}
              limit={data.limit}
              total={data.total}
              onChange={setPage}
            />
          </>
        )}
      </DataState>
    </>
  );
};
