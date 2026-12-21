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
import Expiry from "./pages/Expiry";
import Requisitions from "./pages/Requisitions";
import Departments from "./pages/Departments";
import Categories from "./pages/Categories";
import Users from "./pages/Users";
import WhatsAppSettings from "./pages/WhatsAppSettings";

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
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/warehouses" element={<Warehouses />} />
                      <Route path="/items" element={<Items />} />
                      <Route path="/stocks" element={<Stocks />} />
                      <Route path="/movements" element={<Movements />} />
                      <Route path="/suppliers" element={<Suppliers />} />
                      <Route path="/purchases" element={<Purchases />} />
                      <Route path="/expiry" element={<Expiry />} />
                      <Route path="/requisitions" element={<Requisitions />} />
                      <Route element={<ProtectedRoute adminOnly />}>
                        <Route path="/departments" element={<Departments />} />
                        <Route path="/categories" element={<Categories />} />
                        <Route path="/users" element={<Users />} />
                        <Route path="/whatsapp-settings" element={<WhatsAppSettings />} />
                      </Route>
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
