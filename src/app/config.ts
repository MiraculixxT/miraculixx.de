
export const PRODUCTION = process.env.NODE_ENV === 'production';
export const API_URL = PRODUCTION ? "https://api.miraculixx.de" : "http://localhost:8080";
// Server-side only: internal address inside the docker network, public URL is not reachable from the container
export const SERVER_API_URL = process.env.API_INTERNAL_URL ?? API_URL;
export const SITE_URL = "https://miraculixx.de";
