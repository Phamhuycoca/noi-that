import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./styles.css";

const App = lazy(() => import("./App").then(({ App }) => ({ default: App })));
const PublicPage = lazy(() => import("./features/public"));
// Customers' pages are chosen first, so they never load the internal app.
const published = window.location.pathname.match(/^\/p\/([^/]*)\/?$/);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Suspense>
      {published ? (
        <PublicPage id={published[1]} />
      ) : (
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )}
    </Suspense>
  </StrictMode>,
);
