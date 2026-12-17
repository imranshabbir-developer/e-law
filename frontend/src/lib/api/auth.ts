import { api } from "./client";

export type User = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "super_admin" | "firm_admin" | "junior" | "munshi" | "client";
  firm: number | null;
  firm_name: string | null;
  firm_address?: string | null;
  firm_phone?: string | null;
  phone: string;
  must_change_password: boolean;
  is_active: boolean;
  permission_codes?: string[];
  permissions?: string[];
};

export async function login(login: string, password: string) {
  return api<{ user: User; must_change_password: boolean }>("/api/auth/login/", {
    method: "POST",
    body: JSON.stringify({ login, password }),
  });
}

export async function signup(payload: Record<string, string>) {
  return api<{ user: User; must_change_password: boolean }>("/api/auth/signup/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logout() {
  return api("/api/auth/logout/", { method: "POST" });
}

export async function me() {
  return api<User>("/api/auth/me/");
}

export async function changePassword(payload: {
  current_password?: string;
  new_password: string;
}) {
  return api("/api/auth/change-password/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
