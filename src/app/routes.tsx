import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import { LoginForm } from "../features/auth/components/LoginForm";
import { NotFoundPage } from "../components/Feedback/NotFoundPage";
import { ProtectedRoute } from "../components/Layouts/ProtectedRoute";
import { RequireRole } from "../components/Layouts/RequireRole";
import { DashboardLayout } from "../components/Layouts/DashboardLayout";
import { OrdersPage } from "../features/work-orders/pages/OrdersPage";
import { OrderDetailsPage } from "../features/work-orders/pages/OrderDetailsPage";
import { UsersPage } from "../features/users/pages/UsersPage";

export const routes: RouteObject[] = [
  {
    path: "/login",
    element: <LoginForm />,
  },
  {
    element: <ProtectedRoute />, // Protección del ecosistema privado
    children: [
      {
        element: <DashboardLayout />, // Marco visual administrativo
        children: [
          {
            path: "/orders",
            element: <OrdersPage />, // <- Cero strings hardcodeados aquí
          },
          // Redirección por defecto si entran a la raíz privada "/"
          {
            path: "/",
            element: <Navigate to="/orders" replace />,
          },
          {
            // PASO 4: Ruta paramétrica dedicada para la hidratación atómica de la orden
            path: "orders/:id",
            element: <OrderDetailsPage />,
          },
          {
            element: <RequireRole role="ADMIN" />,
            children: [{ path: "users", element: <UsersPage /> }],
          },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
];

// En GitHub Pages la app vive en una subcarpeta: es el `base` de vite.config.ts
export const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });
