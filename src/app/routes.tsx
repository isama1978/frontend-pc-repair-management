import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { NotFoundPage } from "../components/Feedback/NotFoundPage";
import { ProtectedRoute } from "../components/Layouts/ProtectedRoute";
import { RequireRole } from "../components/Layouts/RequireRole";
import { DashboardLayout } from "../components/Layouts/DashboardLayout";
import { OrdersPage } from "../features/work-orders/pages/OrdersPage";
import { NewOrderPage } from "../features/work-orders/pages/NewOrderPage";
import { OrderDetailsPage } from "../features/work-orders/pages/OrderDetailsPage";
import { ClientsPage } from "../features/clients/pages/ClientsPage";
import { ClientDetailsPage } from "../features/clients/pages/ClientDetailsPage";
import { NewClientPage } from "../features/clients/pages/NewClientPage";
import { InventoryPage } from "../features/inventory/pages/InventoryPage";
import { NewPartPage } from "../features/inventory/pages/NewPartPage";
import { PartDetailsPage } from "../features/inventory/pages/PartDetailsPage";
import { UsersPage } from "../features/users/pages/UsersPage";

export const routes: RouteObject[] = [
  {
    path: "/login",
    element: <LoginPage />,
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
          {
            path: "/orders/new",
            element: <NewOrderPage />,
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
            path: "/clients",
            element: <ClientsPage />,
          },
          {
            path: "/clients/new",
            element: <NewClientPage />,
          },
          {
            path: "/clients/:id",
            element: <ClientDetailsPage />,
          },
          {
            path: "/inventory",
            element: <InventoryPage />,
          },
          {
            path: "/inventory/:id",
            element: <PartDetailsPage />,
          },
          {
            element: <RequireRole role="ADMIN" />,
            children: [
              { path: "/inventory/new", element: <NewPartPage /> },
              { path: "users", element: <UsersPage /> },
            ],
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
