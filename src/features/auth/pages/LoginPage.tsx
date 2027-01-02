import { useForm } from 'react-hook-form';
import { Navigate, useLocation } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Container, TextField, Typography } from '@mui/material';
import * as z from 'zod';
import { useAppSelector } from '../../../app/hooks';
import { SlowServerNotice } from '../../../components/Feedback/SlowServerNotice';
import { APP_NAME } from '../../../config/environment';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { useGetHealthQuery, useLoginMutation } from '../api/authApi';
import { wantedPath } from '../wantedPath';
import type { LoginRequest } from '../types';

// La contraseña solo es obligatoria: hay cuentas anteriores a las reglas actuales.
const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export function LoginPage() {
  const t = useTranslation('login');
  const common = useTranslation('common');
  const errorMessage = useErrorMessage();
  const location = useLocation();
  const isAuthenticated = useAppSelector((state) => state.auth.accessToken !== null);
  const sessionExpired = useAppSelector((state) => state.auth.expired);
  const [login, { isLoading, error }] = useLoginMutation();

  // Despierta la demo mientras la persona escribe. Si demora, avisa SlowServerNotice;
  // si falla no se muestra nada, porque el ingreso va a dar su propio error.
  useGetHealthQuery(undefined, { skip: isAuthenticated });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated) {
    return <Navigate to={wantedPath(location.state)} replace />;
  }

  return (
    <Container component="main" maxWidth={false} sx={{ maxWidth: 440, px: 2.5, py: 10 }}>
      <Box component="form" onSubmit={handleSubmit((data) => void login(data))} noValidate>
        <Typography variant="h1" align="center" gutterBottom sx={{ color: 'brand.accent' }}>
          {APP_NAME}
        </Typography>
        <Typography variant="lead" color="textSecondary" align="center" sx={{ mb: 3 }}>
          {t.subtitle}
        </Typography>

        <SlowServerNotice />
        {sessionExpired && !error && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {t.sessionExpired}
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMessage(error)}
          </Alert>
        )}

        <TextField
          {...register('email')}
          id="email"
          type="email"
          label={t.email}
          autoComplete="email"
          autoFocus
          required
          margin="normal"
          error={!!errors.email}
          helperText={errors.email && common.invalidEmail}
        />
        <TextField
          {...register('password')}
          id="password"
          type="password"
          label={t.password}
          autoComplete="current-password"
          required
          margin="normal"
          error={!!errors.password}
          helperText={errors.password && t.passwordRequired}
        />
        <Button type="submit" variant="contained" fullWidth loading={isLoading} sx={{ mt: 4 }}>
          {t.submit}
        </Button>
      </Box>
    </Container>
  );
}
