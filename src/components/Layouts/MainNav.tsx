import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Box, Button, Drawer, IconButton } from '@mui/material';
import CloseOutlined from '@mui/icons-material/CloseOutlined';
import MenuOutlined from '@mui/icons-material/MenuOutlined';
import { useAppSelector } from '../../app/hooks';
import { useTranslation } from '../../i18n/useTranslation';
import { navItemsFor } from './navigation';

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslation('dashboard');
  const role = useAppSelector((state) => state.auth.user?.role);
  return navItemsFor(role).map(({ to, label }) => (
    <Button
      key={to}
      component={NavLink}
      to={to}
      onClick={onNavigate}
      sx={{
        justifyContent: 'flex-start',
        color: 'text.secondary',
        borderBottom: 1,
        borderColor: 'transparent',
        '&.active': { color: 'text.primary', borderColor: 'brand.accent' },
      }}
    >
      {t[label]}
    </Button>
  ));
}

/** Enlaces a la vista en escritorio; en pantallas angostas, dentro de un panel. */
export function MainNav() {
  const t = useTranslation('dashboard');
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Box
        component="nav"
        aria-label={t.navigation}
        sx={{ display: { xs: 'none', md: 'flex' }, gap: 2, ml: 3 }}
      >
        <NavLinks />
      </Box>

      <IconButton
        color="inherit"
        aria-label={t.openMenu}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        sx={{ display: { md: 'none' }, order: -1, ml: -1.5 }}
      >
        <MenuOutlined fontSize="small" />
      </IconButton>
      <Drawer
        open={open}
        onClose={close}
        sx={{ display: { md: 'none' } }}
        slotProps={{
          paper: { 'aria-label': t.navigation, sx: { width: 280, maxWidth: '85vw', p: 2.5 } },
        }}
      >
        <IconButton
          color="inherit"
          aria-label={t.closeMenu}
          onClick={close}
          sx={{ alignSelf: 'flex-end' }}
        >
          <CloseOutlined fontSize="small" />
        </IconButton>
        <Box component="nav" aria-label={t.navigation} sx={{ display: 'grid', gap: 1 }}>
          <NavLinks onNavigate={close} />
        </Box>
      </Drawer>
    </>
  );
}
