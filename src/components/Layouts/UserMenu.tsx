import { useState } from 'react';
import { Box, Button, Divider, ListSubheader, Menu, MenuItem, Typography } from '@mui/material';
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout } from '../../features/auth/slice/authSlice';
import { setLanguage, type SupportedLanguages } from '../../features/ui/uiSlice';
import { useTranslation } from '../../i18n/useTranslation';
import { useThemeContext } from '../../theme/ThemeContext';

/** Cada idioma se nombra a sí mismo, para reconocerlo aunque no se entienda el actual. */
const LANGUAGE_NAMES: Record<SupportedLanguages, string> = { es: 'Español', en: 'English' };
const LANGUAGES = Object.keys(LANGUAGE_NAMES) as SupportedLanguages[];

/** Reúne quién está conectado, el idioma, el modo y la salida. */
export function UserMenu() {
  const dispatch = useAppDispatch();
  const t = useTranslation('dashboard');
  const { roles } = useTranslation('users');
  const { resolvedMode, toggleMode } = useThemeContext();
  const language = useAppSelector((state) => state.ui.language);
  const user = useAppSelector((state) => state.auth.user);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  if (!user) return null;
  const close = () => setAnchor(null);

  return (
    <>
      <Button
        color="inherit"
        aria-label={`${t.account}: ${user.fullName}`}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ ml: 'auto', mr: -1, minWidth: 44, gap: 1 }}
      >
        <AccountCircleOutlined fontSize="small" />
        <Typography
          component="span"
          variant="body2"
          noWrap
          sx={{ display: { xs: 'none', sm: 'block' }, maxWidth: 240 }}
        >
          {user.fullName}
        </Typography>
      </Button>

      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 260 } }, list: { 'aria-label': t.account } }}
      >
        <ListSubheader role="presentation" sx={{ py: 1, bgcolor: 'transparent', lineHeight: 1.5 }}>
          <Box sx={{ color: 'text.primary', overflowWrap: 'anywhere' }}>{user.fullName}</Box>
          <Typography variant="caption">{roles[user.role]}</Typography>
        </ListSubheader>
        <Divider />
        {LANGUAGES.map((value) => (
          <MenuItem
            key={value}
            role="menuitemradio"
            aria-checked={value === language}
            selected={value === language}
            lang={value}
            onClick={() => {
              dispatch(setLanguage(value));
              close();
            }}
          >
            {LANGUAGE_NAMES[value]}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          onClick={() => {
            toggleMode();
            close();
          }}
        >
          {resolvedMode === 'dark' ? t.useLightMode : t.useDarkMode}
        </MenuItem>
        {/* Sin sesión, ProtectedRoute lleva al ingreso. */}
        <MenuItem onClick={() => dispatch(logout())}>{t.logout}</MenuItem>
      </Menu>
    </>
  );
}
