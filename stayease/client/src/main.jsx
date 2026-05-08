import React from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import store from "./store";
import App from "./App";
import { initFirebaseAnalytics } from "./services/firebase";
import "./index.css";

initFirebaseAnalytics();

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { borderRadius: "12px", fontSize: "14px" },
        }}
      />
    </Provider>
  </React.StrictMode>,
);
