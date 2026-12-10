import { accessProtectedAPI } from "@/components/apiRequests";
import { getToken } from "@/components/tokenCookie";
import { API_URL, PRODUCTION } from "@/app/config";

export type GameAccess = { id: string; name: string; admin: boolean };

const ADJECTIVES = ["Flinker", "Müder", "Lauter", "Schlauer", "Wilder", "Kleiner", "Großer", "Bunter", "Frecher", "Fröhlicher", "Mutiger", "Verpeilter"];
const ANIMALS = ["Otter", "Pinguin", "Fuchs", "Igel", "Dachs", "Uhu", "Hamster", "Biber", "Panda", "Koala", "Waschbär", "Elch"];
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

/** Dev only: a fake user per browser tab (sessionStorage) */
export function devToken() {
  let token = sessionStorage.getItem("gameDevToken");
  if (!token) {
    const id = `9${Array.from({ length: 17 }, () => Math.floor(Math.random() * 10)).join("")}`;
    token = `dev:${id}:${pick(ADJECTIVES)} ${pick(ANIMALS)}`;
    sessionStorage.setItem("gameDevToken", token);
  }
  return token;
}

/** Login token for the WebSocket, null when the user must log in first */
export async function gameToken(): Promise<string | null> {
  return PRODUCTION ? (await getToken()) ?? null : devToken();
}

/** Production redirects to the Discord login on 401, dev sends the per tab fake user */
export function gameFetch(path: string, method = "GET", body: string | null = null): Promise<Response> {
  if (PRODUCTION) return accessProtectedAPI(path, {}, window.location.pathname, method, body);
  return fetch(`${API_URL}/${path}`, { method, body, headers: { Authorization: devToken() } });
}

/** Body without JSON content type: the API's CORS rejects non-simple ones, it parses the raw text */
export async function gameCall(path: string, method = "GET", body: unknown = null): Promise<string> {
  const response = await gameFetch(path, method, body ? JSON.stringify(body) : null);
  const text = await response.text();
  if (!response.ok) throw new Error(`Anfrage fehlgeschlagen (${response.status})${text ? `: ${text}` : ""}`);
  return text;
}
