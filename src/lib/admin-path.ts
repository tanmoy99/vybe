/**
 * The admin console lives at a secret path set in the ADMIN_PATH environment variable
 * (never in the code: the repository is public). The proxy rewrites that path to the
 * internal route below and hides the internal route from everyone else.
 * The secret path is only a curtain: the database refuses admin data to non-admins.
 */
export const ADMIN_INTERNAL_PATH = "/staff-console";

/** "/<secret>" when ADMIN_PATH is set to a long enough, URL-safe value; otherwise null (console off). */
export function adminPublicPath(): string | null {
  const raw = process.env.ADMIN_PATH?.trim().replace(/^\/+|\/+$/g, "") ?? "";
  return /^[A-Za-z0-9_-]{16,80}$/.test(raw) ? `/${raw}` : null;
}
