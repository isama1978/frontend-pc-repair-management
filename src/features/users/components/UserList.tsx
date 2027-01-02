import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useAppSelector } from '../../../app/hooks';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import type { User } from '../../auth/types';

/** Tabla en escritorio; en pantallas angostas, filas apiladas con los mismos datos. */
export function UserList({ users }: { users: User[] }) {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up('md'));
  return isWide ? <UsersTable users={users} /> : <StackedUsers users={users} />;
}

/** El nombre, y cuál es la propia cuenta. */
function UserName({ user }: { user: User }) {
  const t = useTranslation('users');
  const isMe = useAppSelector((state) => state.auth.user?.id === user.id);
  return (
    <Typography component="span" variant="subtitle1">
      {user.fullName}
      {isMe && ` ${t.you}`}
    </Typography>
  );
}

function Access({ user }: { user: User }) {
  const t = useTranslation('users');
  return (
    <Box component="span" sx={{ color: user.isActive ? 'text.primary' : 'text.secondary' }}>
      {user.isActive ? t.active : t.inactive}
    </Box>
  );
}

function UsersTable({ users }: { users: User[] }) {
  const t = useTranslation('users');
  const format = useFormat();
  return (
    <Table sx={{ tableLayout: 'fixed', '& td': { overflowWrap: 'anywhere' } }}>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: '28%' }}>{t.name}</TableCell>
          <TableCell sx={{ width: '30%' }}>{t.email}</TableCell>
          <TableCell sx={{ width: '16%' }}>{t.role}</TableCell>
          <TableCell sx={{ width: '13%' }}>{t.access}</TableCell>
          <TableCell sx={{ width: '13%' }}>{t.createdAt}</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <UserName user={user} />
            </TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>{t.roles[user.role]}</TableCell>
            <TableCell>
              <Access user={user} />
            </TableCell>
            <TableCell sx={{ color: 'text.secondary' }}>
              <time dateTime={user.createdAt}>{format.shortDate(user.createdAt)}</time>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StackedUsers({ users }: { users: User[] }) {
  const t = useTranslation('users');
  const format = useFormat();
  return (
    <Box
      component="ul"
      aria-label={t.title}
      sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'text.secondary' }}
    >
      {users.map((user) => (
        <Box
          component="li"
          key={user.id}
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            gap: 2,
            py: 2,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Box sx={{ overflowWrap: 'anywhere' }}>
            <UserName user={user} />
            <Typography variant="body2" color="textSecondary">
              {user.email}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {t.since}{' '}
              <time dateTime={user.createdAt}>{format.shortDate(user.createdAt)}</time>
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <div>{t.roles[user.role]}</div>
            <Typography variant="body2" component="div">
              <Access user={user} />
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
