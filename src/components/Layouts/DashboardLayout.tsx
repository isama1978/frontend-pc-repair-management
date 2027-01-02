import { Outlet, ScrollRestoration } from 'react-router-dom';
import { AppBar, Box, Container, Toolbar, Typography } from '@mui/material';
import { APP_NAME } from '../../config/environment';
import { Notifier } from '../Feedback/Notifier';
import { SlowServerNotice } from '../Feedback/SlowServerNotice';
import { MainNav } from './MainNav';
import { UserMenu } from './UserMenu';

const PAGE_WIDTH = { width: '100%', maxWidth: 1440, mx: 'auto', px: { xs: 2.5, md: 8 } } as const;

/** Marco de las pantallas con sesión: barra superior, avisos y contenido. */
export function DashboardLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar disableGutters sx={PAGE_WIDTH}>
          <Typography variant="h4" component="span" sx={{ color: 'brand.accent' }}>
            {APP_NAME}
          </Typography>
          <MainNav />
          <UserMenu />
        </Toolbar>
      </AppBar>

      <Container
        component="main"
        disableGutters
        maxWidth={false}
        sx={{ ...PAGE_WIDTH, py: 5, flexGrow: 1 }}
      >
        <SlowServerNotice />
        {/* Una pantalla nueva empieza arriba; "atrás" vuelve a donde se estaba. */}
        <ScrollRestoration />
        <Outlet />
      </Container>
      <Notifier />
    </Box>
  );
}
