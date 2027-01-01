import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as zod from "zod";
import {
  Box,
  Button,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Container,
} from "@mui/material";
import { useAppSelector } from "../../../app/hooks";
import { useLoginMutation } from "../api/authApi";
import type { LoginRequest } from "../types";
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_NAME } from '../../../config/environment';
import { uiDictionaries } from '../../../config/i18nDictionaries';
import { useErrorMessage } from '../../../config/useErrorMessage';

// La contraseña solo es obligatoria: hay cuentas anteriores a las reglas actuales.
const loginSchema = zod.object({
  email: zod.email(),
  password: zod.string().min(1),
});

export const LoginForm: React.FC = () => {
  const isAuthenticated = useAppSelector((state) => state.auth.accessToken !== null);
  const sessionExpired = useAppSelector((state) => state.auth.expired);
  const [login, { isLoading, error }] = useLoginMutation();
  const errorMessage = useErrorMessage();
  const navigate = useNavigate();

  // 1. Obtenemos el idioma activo ('es', 'en')
  const currentLang = useAppSelector((state) => state.ui.language);
  
  // 2. Apuntamos al set de textos correspondiente
  const t = uiDictionaries[currentLang].login;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = (data: LoginRequest) => {
    void login(data);
  };

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/orders", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  return (
    <Container component="main" maxWidth={false} sx={{ maxWidth: 440, py: 10 }}>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Typography
          component="h1"
          variant="h1"
          align="center"
          gutterBottom
          sx={{ color: "brand.accent" }}
        >
          {APP_NAME}
        </Typography>
        <Typography
          variant="lead"
          color="textSecondary"
          align="center"
          sx={{ mb: 3 }}
        >
          {t.subtitle}
        </Typography>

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
          margin="normal"
          required
          fullWidth
          id="email"
          label={t.email}
          autoComplete="email"
          autoFocus
          {...register("email")}
          error={!!errors.email}
          helperText={errors.email && t.invalidEmail}
        />

        <TextField
          margin="normal"
          required
          fullWidth
          label={t.password}
          type="password"
          id="password"
          autoComplete="current-password"
          {...register("password")}
          error={!!errors.password}
          helperText={errors.password && t.passwordRequired}
        />

        <Button
          type="submit"
          fullWidth
          variant="contained"
          disabled={isLoading}
          sx={{ mt: 4 }}
        >
          {isLoading ? (
            <CircularProgress size={24} color="inherit" />
          ) : (
            t.submit
          )}
        </Button>
      </Box>
    </Container>
  );
};
