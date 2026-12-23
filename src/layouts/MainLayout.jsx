import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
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
import LogoutIcon from "@mui/icons-material/LogoutOutlined";
import PersonIcon from "@mui/icons-material/PersonOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import SettingsIcon from "@mui/icons-material/SettingsOutlined";
import AssessmentIcon from "@mui/icons-material/AssessmentOutlined";
import { useAuth } from "../context/AuthContext";
import useIsMobile from "../hooks/useIsMobile";
import ProfileDialog from "../components/ProfileDialog";
import client from "../api/client";
import { navItems, settingsItems as allSettingsItems } from "../navigation";


const DRAWER_WIDTH = 240;

export default function MainLayout() {
  const { user, logout, can } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [anchorEl, setAnchorEl] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsAnchorEl, setSettingsAnchorEl] = useState(null);
  const [reportsAnchorEl, setReportsAnchorEl] = useState(null);
  const [whatsappStatus, setWhatsappStatus] = useState(null);

  const items = navItems.filter((item) => can(item.permission));
  const settingsItems = allSettingsItems.filter((item) => can(item.permission));
  const bottomNavRef = useRef(null);

  // Highlight the tab for nested pages too (e.g. /purchases/12 -> /purchases).
  const activeNavKey =
    items.find((item) =>
      item.key === "/" ? location.pathname === "/" : location.pathname.startsWith(item.key)
    )?.key ?? false;

  // Keep the active tab visible in the scrollable mobile bar.
  useEffect(() => {
    if (!isMobile) return;
    bottomNavRef.current
      ?.querySelector(".Mui-selected")
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [isMobile, activeNavKey]);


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
            selected={activeNavKey === item.key}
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
            {settingsItems.length > 0 && (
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
            {can("reports.view") && (
              <>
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
              </>
            )}
            <Button
              onClick={(e) => setAnchorEl(e.currentTarget)}
              aria-label="حساب المستخدم"
              startIcon={<PersonIcon />}
              endIcon={<KeyboardArrowDownIcon />}
              sx={{
                color: "text.primary",
                fontWeight: 600,
                minWidth: 0,
                maxWidth: { xs: 160, sm: 260 },
                "& .MuiButton-startIcon": { color: "primary.main" },
              }}
            >
              <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user?.name}
              </Box>
            </Button>
            <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  {user?.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {user?.role_label}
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
          sx={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 1100,
            pb: "env(safe-area-inset-bottom)",
          }}
        >
          <BottomNavigation
            ref={bottomNavRef}
            showLabels
            value={activeNavKey}
            onChange={(_, value) => navigate(value)}
            sx={{
              justifyContent: "flex-start",
              overflowX: "auto",
              overflowY: "hidden",
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
              WebkitOverflowScrolling: "touch",
            }}
          >
            {items.map((item) => (
              <BottomNavigationAction
                key={item.key}
                value={item.key}
                label={item.label}
                icon={item.icon}
                sx={{
                  flex: "0 0 auto",
                  minWidth: 80,
                  px: 1,
                  "& .MuiBottomNavigationAction-label": {
                    whiteSpace: "nowrap",
                    fontSize: "0.75rem",
                  },
                  "& .MuiBottomNavigationAction-label.Mui-selected": {
                    fontSize: "0.8rem",
                  },
                }}
              />
            ))}
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
}
