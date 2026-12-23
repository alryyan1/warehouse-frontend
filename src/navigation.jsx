import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import DashboardIcon from "@mui/icons-material/DashboardOutlined";
import InventoryIcon from "@mui/icons-material/Inventory2Outlined";
import StoreIcon from "@mui/icons-material/StorefrontOutlined";
import StorageIcon from "@mui/icons-material/StorageOutlined";
import SwapHorizIcon from "@mui/icons-material/SwapHorizOutlined";
import LocalShippingIcon from "@mui/icons-material/LocalShippingOutlined";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLongOutlined";
import RequestQuoteIcon from "@mui/icons-material/RequestQuoteOutlined";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCartOutlined";
import EventBusyIcon from "@mui/icons-material/EventBusyOutlined";
import GroupIcon from "@mui/icons-material/GroupOutlined";
import AssignmentIcon from "@mui/icons-material/AssignmentOutlined";
import ApartmentIcon from "@mui/icons-material/ApartmentOutlined";
import CategoryIcon from "@mui/icons-material/CategoryOutlined";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettingsOutlined";

/**
 * Pages and the permission needed to open them (an array means "any of these").
 * Must match the route permissions in backend/routes/api.php.
 */
export const navItems = [
  { key: "/", icon: <DashboardIcon />, label: "الرئيسية", permission: "dashboard.view" },
  { key: "/items", icon: <InventoryIcon />, label: "الأصناف", permission: "items.view" },
  { key: "/stocks", icon: <StorageIcon />, label: "الأرصدة", permission: "stocks.view" },
  { key: "/movements", icon: <SwapHorizIcon />, label: "الحركات", permission: "movements.view" },
  { key: "/suppliers", icon: <LocalShippingIcon />, label: "الموردون", permission: "suppliers.view" },
  {
    key: "/purchase-requests",
    icon: <RequestQuoteIcon />,
    label: "طلبات الشراء",
    permission: "purchase_requests.view",
  },
  { key: "/purchase-orders", icon: <ShoppingCartIcon />, label: "أوامر الشراء", permission: "purchase_orders.view" },
  { key: "/purchases", icon: <ReceiptLongIcon />, label: "فواتير الشراء", permission: "purchases.view" },
  { key: "/expiry", icon: <EventBusyIcon />, label: "الصلاحية", permission: "stocks.view" },
  {
    key: "/requisitions",
    icon: <AssignmentIcon />,
    label: "طلبات الأقسام",
    permission: ["requisitions.view.own", "requisitions.view.all"],
  },
];

export const settingsItems = [
  { key: "/warehouses", icon: <StoreIcon fontSize="small" />, label: "المخازن", permission: "warehouses.manage" },
  { key: "/departments", icon: <ApartmentIcon fontSize="small" />, label: "الأقسام", permission: "departments.manage" },
  { key: "/categories", icon: <CategoryIcon fontSize="small" />, label: "الفئات", permission: "categories.manage" },
  { key: "/users", icon: <GroupIcon fontSize="small" />, label: "المستخدمون", permission: "users.manage" },
  {
    key: "/roles",
    icon: <AdminPanelSettingsIcon fontSize="small" />,
    label: "الأدوار والصلاحيات",
    permission: "roles.manage",
  },
  {
    key: "/whatsapp-settings",
    icon: <WhatsAppIcon fontSize="small" />,
    label: "إعدادات واتساب",
    permission: "whatsapp.settings",
  },
];

/** Where to send a user who may not open the page they asked for (e.g. "/" without dashboard). */
export function firstAllowedPath(can) {
  // Requests come first: for department staff that is the page they work in.
  const preferred = ["/", "/requisitions"];
  const pages = [...navItems, ...settingsItems].sort(
    (a, b) => (preferred.includes(b.key) ? 1 : 0) - (preferred.includes(a.key) ? 1 : 0)
  );
  return pages.find((item) => can(item.permission))?.key ?? null;
}
