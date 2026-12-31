
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import "./styles/fonts";
  import "./styles/agency/site.css";
  import "./styles/agency/blocks.css";
  import "./styles/agency/mobile.css";
  import "./styles/agency/bridge.css";
  import "@/i18n";

  createRoot(document.getElementById("root")!).render(<App />);
  