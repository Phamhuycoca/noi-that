import { useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { roles, type State } from "../model";
import { Login } from "../features/login";
import { Admin } from "../shared/Admin";
import { screens } from "./paths";

export function AppRoutes({
  session,
  update,
}: {
  session: State | null;
  update: (state: State | null) => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, toggle] = useState(window.innerWidth < 900);
  function exit() {
    update(null);
    navigate("/login", { replace: true });
  }
  function page(key: string, group?: number) {
    if (!session)
      return (
        <Navigate
          to="/login"
          replace
          state={{ from: location.pathname + location.search }}
        />
      );
    if (group !== undefined && !roles[session.role].includes(group))
      return <Navigate to="/admin" replace />;
    return (
      <Admin
        key={key}
        screen={key}
        collapsed={collapsed}
        toggle={toggle}
        state={session}
        exit={exit}
        update={update}
      />
    );
  }
  const from = location.state?.from;
  const destination =
    typeof from === "string" &&
    screens.some((s) => s.path === from.split("?")[0])
      ? from
      : "/admin";
  return (
    <Routes>
      <Route
        path="/login"
        element={
          session ? (
            <Navigate to={destination} replace />
          ) : (
            <Login enter={update} />
          )
        }
      />
      <Route path="/admin" element={page("home")} />
      {screens.map(({ key, path, group }) => (
        <Route key={key} path={path} element={page(key, group)} />
      ))}
      <Route
        path="*"
        element={<Navigate to={session ? "/admin" : "/login"} replace />}
      />
    </Routes>
  );
}
