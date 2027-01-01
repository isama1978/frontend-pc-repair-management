import { MenuItem, TextField, type SxProps } from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';
import { useGetUsersQuery } from '../../users/api/usersApi';

interface TechnicianSelectProps {
  value: string;
  onChange: (id: string) => void;
  sx?: SxProps;
}

/** Cualquier usuario puede tener órdenes, también un administrador o quien ya no trabaja. */
export function TechnicianSelect({ value, onChange, sx }: TechnicianSelectProps) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  // 100 es el máximo de la API; alcanza de sobra para un taller.
  const { data, isError, isFetching, refetch } = useGetUsersQuery({
    includeInactive: true,
    limit: 100,
  });
  const users = data?.items ?? [];
  const isListed = users.some(({ id }) => id === value);

  return (
    <TextField
      select
      id="technician"
      label={t.technician}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={isError}
      helperText={isError ? t.techniciansError : undefined}
      slotProps={{
        select: {
          displayEmpty: true,
          onOpen: () => {
            if (isError) void refetch();
          },
        },
        inputLabel: { shrink: true },
      }}
      sx={sx}
    >
      <MenuItem value="">{t.technicianAll}</MenuItem>
      {/* El de la dirección, mientras carga la lista o si no figura en ella. */}
      {value && !isListed && (
        <MenuItem value={value}>{isFetching ? common.loading : t.unknownTechnician}</MenuItem>
      )}
      {users.map(({ id, fullName, isActive }) => (
        <MenuItem key={id} value={id}>
          {isActive ? fullName : t.inactiveTechnician(fullName)}
        </MenuItem>
      ))}
    </TextField>
  );
}
