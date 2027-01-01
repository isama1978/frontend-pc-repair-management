import { NavLink, Outlet } from 'react-router-dom';
import { AppBar, Box, Button, Container, IconButton, Toolbar, Typography } from '@mui/material';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { APP_NAME } from '../../config/environment';
import { uiDictionaries } from '../../config/i18nDictionaries';
import { logout } from '../../features/auth/slice/authSlice';
import { useThemeContext } from '../../theme/ThemeContext';
import { LanguageSelector } from './LanguageSelector';

/** Provisorio: HT-06 reúne las opciones en un menú del usuario. */
export function DashboardLayout() {
  const dispatch = useAppDispatch();
  const { resolvedMode, toggleMode } = useThemeContext();
  const language = useAppSelector((state) => state.ui.language);
  const user = useAppSelector((state) => state.auth.user);
  const t = uiDictionaries[language].dashboard;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar
          disableGutters
          sx={{
            flexWrap: 'wrap',
            columnGap: 2,
            width: '100%',
            maxWidth: 1440,
            mx: 'auto',
            px: { xs: 2.5, md: 8 },
            py: 1,
          }}
        >
          <Typography variant="h4" component="span" sx={{ color: 'brand.accent' }}>
            {APP_NAME}
          </Typography>
          <Button
            component={NavLink}
            to="/orders"
            sx={{
              color: 'text.secondary',
              borderBottom: 1,
              borderColor: 'transparent',
              '&.active': { color: 'text.primary', borderColor: 'brand.accent' },
            }}
          >
            {t.orders}
          </Button>

          {user && (
            <Typography
              variant="body2"
              color="textSecondary"
              // En celular pasa a la última línea, para que los botones queden junto al nombre.
              sx={{ order: { xs: 1, md: 0 }, width: { xs: '100%', md: 'auto' }, ml: { md: 'auto' } }}
            >
              {user.fullName} · {user.role}
            </Typography>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', ml: { xs: 'auto', md: 0 } }}>
            <LanguageSelector />
            <IconButton
              color="inherit"
              onClick={toggleMode}
              aria-label={resolvedMode === 'dark' ? t.useLightMode : t.useDarkMode}
            >
              {resolvedMode === 'dark' ? (
                <LightModeOutlined fontSize="small" />
              ) : (
                <DarkModeOutlined fontSize="small" />
              )}
            </IconButton>
            {/* Sin sesión, ProtectedRoute lleva al ingreso. */}
            <Button onClick={() => dispatch(logout())}>{t.logout}</Button>
          </Box>
        </Toolbar>
      </AppBar>

      <Container
        component="main"
        disableGutters
        maxWidth={false}
        sx={{ maxWidth: 1440, px: { xs: 2.5, md: 8 }, py: 5, flexGrow: 1 }}
      >
        <Outlet />
      </Container>
    </Box>
  );
}
