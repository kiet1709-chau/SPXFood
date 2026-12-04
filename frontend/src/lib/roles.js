const KNOWN_ROLES = new Set(["CUSTOMER", "RESTAURANT", "DRIVER", "ADMIN"]);

export function normalizeRole(role) {
  if (typeof role !== "string") return "";

  const normalized = role.trim().toUpperCase();
  return KNOWN_ROLES.has(normalized) ? normalized : "";
}
