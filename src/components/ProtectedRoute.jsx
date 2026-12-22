import { Navigate, Outlet } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useAuth } from "../context/AuthContext";
import { firstAllowedPath } from "../navigation";

/**
 * Without `permission`: only requires a signed-in user.
 * With `permission` (string, or array = any of them): otherwise sends the user to the
 * first page they are allowed to open.
 */
export default function ProtectedRoute({ permission }) {
  const { user, can } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (permission && !can(permission)) {
    const fallback = firstAllowedPath(can);
    if (fallback) return <Navigate to={fallback} replace />;

    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <Typography variant="h6">لا توجد صلاحيات لحسابك</Typography>
        <Typography color="text.secondary">يرجى التواصل مع مدير النظام</Typography>
      </Box>
    );
  }

  return <Outlet />;
}
