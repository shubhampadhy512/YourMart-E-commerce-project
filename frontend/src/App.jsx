// import { useState } from "react";
import { useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import "./App.css";
// import "./CurrencyConvertor.jsx"
// import CurrencyConvertor from "./CurrencyConvertor.jsx";
import Footer from "./component/Footer.jsx";
import NavBar from "./component/NavBar.jsx";
import { useAuth } from "./context/useAuth.js";

function App() {
  const { pathname, search, hash } = useLocation();
  const { sessionError, refreshSession } = useAuth();
  const isAuthPage = pathname === "/login" || pathname === "/register";

  useLayoutEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, search, hash]);

  return (
    <div className="root">
      {!isAuthPage && <NavBar />}
      {sessionError && !isAuthPage && (
        <div className="session-error" role="alert">
          <span>{sessionError}</span>
          <button onClick={refreshSession} type="button">Retry</button>
        </div>
      )}
      <Outlet />
      {!isAuthPage && <Footer />}
    </div>
  );
}

export default App;
