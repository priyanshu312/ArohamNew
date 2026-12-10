// Small bits of login-page state that survive a refresh (sessionStorage, same keys as before).
import { sessionStore } from "@/lib/storage";

export const authSession = {
  /** Set by AuthContext when a session ends ("you were signed out", "account blocked"...). */
  getNotice: () => sessionStore.getString("Ishavya_auth_notice") || "",
  clearNotice: () => sessionStore.remove("Ishavya_auth_notice"),
  getTab: () => sessionStore.getString("Ishavya_auth_tab"),
  setTab: (tab: "signin" | "signup") => sessionStore.set("Ishavya_auth_tab", tab),
};
