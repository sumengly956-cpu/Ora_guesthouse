export const ROLES = { ADMIN: "ADMIN", STAFF: "STAFF", USER: "USER" };

// Turns "ROLE_ADMIN", "admin", "ADMIN" ... into ADMIN / STAFF / USER (null when logged out)
export const roleOf = (user) => {
  if (!user) return null;
  const r = String(user.role ?? "").toUpperCase();
  if (r.includes("ADMIN")) return ROLES.ADMIN;
  if (r.includes("STAFF")) return ROLES.STAFF;
  return ROLES.USER;
};

// "010234567" -> "•••••4567"
export const maskId = (value) => {
  const v = String(value ?? "");
  return v ? "•".repeat(Math.max(v.length - 4, 0)) + v.slice(-4) : "";
};
