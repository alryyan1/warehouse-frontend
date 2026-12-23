import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CacheProvider } from "@emotion/react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import rtlCache from "./theme/rtlCache";
import theme from "./theme/theme";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./components/NotificationProvider";
import { ConfirmProvider } from "./components/ConfirmProvider";
import ProtectedRoute from "./components/ProtectedRoute";
import MainLayout from "./layouts/MainLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Warehouses from "./pages/Warehouses";
import Items from "./pages/Items";
import Stocks from "./pages/Stocks";
import Movements from "./pages/Movements";
import Suppliers from "./pages/Suppliers";
import Purchases from "./pages/Purchases";
import PurchaseRequests from "./pages/PurchaseRequests";
import PurchaseOrders from "./pages/PurchaseOrders";
import Expiry from "./pages/Expiry";
import Requisitions from "./pages/Requisitions";
import Departments from "./pages/Departments";
import Categories from "./pages/Categories";
import Users from "./pages/Users";
import Roles from "./pages/Roles";
import WhatsAppSettings from "./pages/WhatsAppSettings";
import { navItems, settingsItems } from "./navigation";

// Page per path; which permission opens each one is defined in navigation.jsx.
const pages = {
  "/": <Dashboard />,
  "/items": <Items />,
  "/stocks": <Stocks />,
  "/movements": <Movements />,
  "/suppliers": <Suppliers />,
  "/purchase-requests": <PurchaseRequests />,
  "/purchase-orders": <PurchaseOrders />,
  "/purchases": <Purchases />,
  "/expiry": <Expiry />,
  "/requisitions": <Requisitions />,
  "/warehouses": <Warehouses />,
  "/departments": <Departments />,
  "/categories": <Categories />,
  "/users": <Users />,
  "/roles": <Roles />,
  "/whatsapp-settings": <WhatsAppSettings />,
};

export default function App() {
  return (
    <CacheProvider value={rtlCache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <NotificationProvider>
          <ConfirmProvider>
            <AuthProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route element={<ProtectedRoute />}>
                    <Route element={<MainLayout />}>
                      {[...navItems, ...settingsItems].map((page) => (
                        <Route key={page.key} element={<ProtectedRoute permission={page.permission} />}>
                          <Route path={page.key} element={pages[page.key]} />
                        </Route>
                      ))}
                    </Route>
                  </Route>
                </Routes>
              </BrowserRouter>
            </AuthProvider>
          </ConfirmProvider>
        </NotificationProvider>
      </ThemeProvider>
    </CacheProvider>
  );
}
