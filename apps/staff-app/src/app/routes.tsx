
import { createBrowserRouter } from "react-router";
import StaffApplication from "../App";

const portalBase =
  import.meta.env.VITE_PORTAL_BASE ||
  (import.meta.env.VITE_PORTAL === "admin" ? "/" : "/staff");

export const router = createBrowserRouter(
  [
    {
      path: "/",
      Component: StaffApplication,
    },
  ],
  {
    basename: portalBase,
  },
);
