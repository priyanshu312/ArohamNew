const isStandaloneProxy =
  typeof window !== "undefined" && window.location && window.location.port === "3001";
const isLocal =
  typeof window !== "undefined" &&
  window.location &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname.startsWith("192.168."));
const envBase =
  (import.meta.env.VITE_API_BASE_URL as string) ||
  ((import.meta.env.VITE_API_BASE as string) || "").replace(/\/api\/?$/, "");

export const API_BASE_URL = isStandaloneProxy
  ? ""
  : envBase || (isLocal ? "http://localhost:5000" : "https://Nakshra.onrender.com");
