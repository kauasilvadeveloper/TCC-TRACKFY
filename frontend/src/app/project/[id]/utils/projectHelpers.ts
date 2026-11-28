import Cookies from "js-cookie";
import { Sprint } from "../types";

export function formatDate(dateStr?: string): string {
  if (!dateStr) return "Sem prazo";
  return new Date(dateStr).toLocaleDateString("pt-BR");
}

export function toInputDate(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toISOString().split("T")[0];
  } catch {
    return "";
  }
}

export function getSprintStatus(sprint?: Sprint | null): {
  label: string;
  color: string;
} {
  if (!sprint?.prazoSprint) return { label: "Sem prazo", color: "#64748b" };
  return new Date(sprint.prazoSprint) >= new Date()
    ? { label: "Ativa", color: "#10b981" }
    : { label: "Encerrada", color: "#f87171" };
}

export const getToken = (): string =>
  Cookies.get("trackfy_token") || localStorage.getItem("trackfy_token") || "";

export const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` });

export function getCurrentUserFromCookie(): any | null {
  const raw = Cookies.get("trackfy_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function extractCurrentUserId(): string | number | null {
  const parsed = getCurrentUserFromCookie();
  if (!parsed) return null;
  return (
    parsed.id ??
    parsed.usuarioId ??
    parsed.fkUsuario ??
    parsed.FK_usuario ??
    parsed.user?.id ??
    null
  );
}
