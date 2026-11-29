import React from "react";
import { BrowserRouter } from "react-router-dom";
import { AdminPortalRoot } from "./AdminPortalRoot";

export function App() {
  return (
    <BrowserRouter>
      <AdminPortalRoot basePath="" />
    </BrowserRouter>
  );
}

export default App;
