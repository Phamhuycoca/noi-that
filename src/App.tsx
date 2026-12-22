import { AppRoutes } from "./router/AppRoutes";
import type { State } from "./model";
import { useEffect, useState } from "react";
import { ConfigProvider } from "antd";
export function App() {
  const [session, setSession] = useState<State | null>();
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const r = await fetch("/api/state");
        const data = r.ok ? await r.json() : null;
        if (active) setSession(data);
      } catch {
        if (active) setSession(null);
      }
    }
    if (session === undefined) void check();
    const timer = session
      ? setInterval(async () => {
          try {
            if ((await fetch("/api/state")).status === 401 && active)
              setSession(null);
          } catch {
            return;
          }
        }, 60000)
      : undefined;
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [session]);
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#5146e5",
          borderRadius: 9,
          fontFamily: "Segoe UI, Arial, sans-serif",
        },
      }}
    >
      {session !== undefined && (
        <AppRoutes session={session} update={setSession} />
      )}
    </ConfigProvider>
  );
}
