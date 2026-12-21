import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Avatar from "@mui/material/Avatar";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Chip from "@mui/material/Chip";
import Tooltip from "@mui/material/Tooltip";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import DashboardIcon from "@mui/icons-material/DashboardOutlined";
import InventoryIcon from "@mui/icons-material/Inventory2Outlined";
import StoreIcon from "@mui/icons-material/StorefrontOutlined";
import StorageIcon from "@mui/icons-material/StorageOutlined";
import SwapHorizIcon from "@mui/icons-material/SwapHorizOutlined";
import LocalShippingIcon from "@mui/icons-material/LocalShippingOutlined";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLongOutlined";
import EventBusyIcon from "@mui/icons-material/EventBusyOutlined";
import GroupIcon from "@mui/icons-material/GroupOutlined";
import AssignmentIcon from "@mui/icons-material/AssignmentOutlined";
import ApartmentIcon from "@mui/icons-material/ApartmentOutlined";
import CategoryIcon from "@mui/icons-material/CategoryOutlined";
import LogoutIcon from "@mui/icons-material/LogoutOutlined";
import PersonIcon from "@mui/icons-material/PersonOutlined";
import SettingsIcon from "@mui/icons-material/SettingsOutlined";
import AssessmentIcon from "@mui/icons-material/AssessmentOutlined";
import { useAuth } from "../context/AuthContext";
import useIsMobile from "../hooks/useIsMobile";
import ProfileDialog from "../components/ProfileDialog";
import client from "../api/client";

const navItems = [
  { key: "/", icon: <DashboardIcon />, label: "الرئيسية" },
  { key: "/items", icon: <InventoryIcon />, label: "الأصناف" },
  { key: "/stocks", icon: <StorageIcon />, label: "الأرصدة" },
  { key: "/movements", icon: <SwapHorizIcon />, label: "الحركات" },
  { key: "/suppliers", icon: <LocalShippingIcon />, label: "الموردون" },
  { key: "/purchases", icon: <ReceiptLongIcon />, label: "المشتريات" },
  { key: "/expiry", icon: <EventBusyIcon />, label: "الصلاحية" },
  { key: "/requisitions", icon: <AssignmentIcon />, label: "طلبات الأقسام" },
];

const DRAWER_WIDTH = 240;

export default function MainLayout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [anchorEl, setAnchorEl] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsAnchorEl, setSettingsAnchorEl] = useState(null);
  const [reportsAnchorEl, setReportsAnchorEl] = useState(null);
  const [whatsappStatus, setWhatsappStatus] = useState(null);

  const items = navItems;

  const settingsItems = [
    { key: "/warehouses", icon: <StoreIcon fontSize="small" />, label: "المخازن" },
    { key: "/departments", icon: <ApartmentIcon fontSize="small" />, label: "الأقسام" },
    { key: "/categories", icon: <CategoryIcon fontSize="small" />, label: "الفئات" },
    { key: "/users", icon: <GroupIcon fontSize="small" />, label: "المستخدمون" },
    { key: "/whatsapp-settings", icon: <WhatsAppIcon fontSize="small" />, label: "إعدادات واتساب" },
  ];

  useEffect(() => {
    client
      .get("/whatsapp/status")
      .then(({ data }) => setWhatsappStatus(data))
      .catch(() => setWhatsappStatus(null));
  }, []);

  async function handleLogout() {
    setAnchorEl(null);
    await logout();
    navigate("/login");
  }

  const drawerContent = (
    <Box sx={{ pt: 1 }}>
      <Typography variant="h6" fontWeight={700} align="center" color="primary" sx={{ py: 2 }}>
        نظام المخزن
      </Typography>
      <Divider />
      <List>
        {items.map((item) => (
          <ListItemButton
            key={item.key}
            selected={location.pathname === item.key}
            onClick={() => navigate(item.key)}
            sx={{ mx: 1, my: 0.5, borderRadius: 2 }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      {!isMobile && (
        <Drawer
          variant="permanent"
          anchor="left"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box", border: "none" },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <AppBar position="sticky" sx={{ bgcolor: "background.paper" }}>
          <Toolbar sx={{ gap: 1 }}>
            {isMobile && (
              <Typography variant="h6" fontWeight={700} color="primary" sx={{ flexGrow: 1 }}>
                نظام المخزن
              </Typography>
            )}
            {!isMobile && <Box sx={{ flexGrow: 1 }} />}
            {whatsappStatus?.configured && whatsappStatus?.display_phone_number && (
              <Tooltip title={whatsappStatus.verified_name ? `واتساب: ${whatsappStatus.verified_name}` : "رقم واتساب"}>
                <Chip
                  size="small"
                  icon={<WhatsAppIcon sx={{ color: "#25D366 !important" }} />}
                  label={whatsappStatus.display_phone_number}
                  variant="outlined"
                  dir="ltr"
                  sx={{ display: { xs: "none", sm: "inline-flex" } }}
                />
              </Tooltip>
            )}
            {isAdmin && (
              <>
                <IconButton
                  onClick={(e) => setSettingsAnchorEl(e.currentTarget)}
                  size="small"
                  aria-label="الإعدادات"
                >
                  <SettingsIcon />
                </IconButton>
                <Menu
                  anchorEl={settingsAnchorEl}
                  open={!!settingsAnchorEl}
                  onClose={() => setSettingsAnchorEl(null)}
                >
                  {settingsItems.map((item) => (
                    <MenuItem
                      key={item.key}
                      selected={location.pathname === item.key}
                      onClick={() => {
                        setSettingsAnchorEl(null);
                        navigate(item.key);
                      }}
                    >
                      <ListItemIcon>{item.icon}</ListItemIcon>
                      <ListItemText>{item.label}</ListItemText>
                    </MenuItem>
                  ))}
                </Menu>
              </>
            )}
            <IconButton
              onClick={(e) => setReportsAnchorEl(e.currentTarget)}
              size="small"
              aria-label="التقارير"
            >
              <AssessmentIcon />
            </IconButton>
            <Menu
              anchorEl={reportsAnchorEl}
              open={!!reportsAnchorEl}
              onClose={() => setReportsAnchorEl(null)}
            >
              <MenuItem disabled>
                <ListItemText>لا توجد تقارير بعد</ListItemText>
              </MenuItem>
            </Menu>
            <IconButton
              onClick={(e) => setAnchorEl(e.currentTarget)}
              size="small"
              aria-label="حساب المستخدم"
            >
              <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main", fontSize: 15 }}>
                {user?.name?.charAt(0)}
              </Avatar>
            </IconButton>
            <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  {user?.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {user?.role === "admin" ? "مدير" : "موظف"}
                </Typography>
              </Box>
              <Divider />
              <MenuItem
                onClick={() => {
                  setAnchorEl(null);
                  setProfileOpen(true);
                }}
              >
                <ListItemIcon>
                  <PersonIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>الملف الشخصي</ListItemText>
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>تسجيل الخروج</ListItemText>
              </MenuItem>
            </Menu>
            <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: isMobile ? 1.5 : 3,
            pb: isMobile ? 9 : 3,
          }}
        >
          <Outlet />
        </Box>
      </Box>

      {isMobile && (
        <Paper
          elevation={3}
          sx={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 1100 }}
        >
          <BottomNavigation
            showLabels
            value={location.pathname}
            onChange={(_, value) => navigate(value)}
          >
            {navItems.map((item) => (
              <BottomNavigationAction
                key={item.key}
                value={item.key}
                label={item.label}
                icon={item.icon}
              />
            ))}
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
}
