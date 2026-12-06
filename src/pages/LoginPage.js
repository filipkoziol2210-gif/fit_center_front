
import { useState, useEffect, useRef, useCallback } from "react";
import logo from "../ikonka.png";
import { apiJson, jsonBody } from "../api";

function LoginPage({ changePage, setLoggedInUser, setIsAdmin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [googleError, setGoogleError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  const googleButtonRef = useRef(null);
  const googleSubmittingRef = useRef(false);

  // Zwykłe logowanie - pozostaje bez zmian
  async function handleLogin(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    setIsSubmitting(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      const data = await apiJson("/api/login/", {
        method: "POST",
        ...jsonBody({ email: normalizedEmail, password }),
      });

      if (!data.success) {
        throw new Error(data.error || "Logowanie nie powiodło się.");
      }

      setLoggedInUser(normalizedEmail);
      setIsAdmin(data.role === "admin");
      changePage("home");
    } catch (err) {
      console.error("LOGIN ERROR:", err);
      setError(err.message || "Nie udało się zalogować.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Obsługa odpowiedzi Google
  const handleGoogleResponse = useCallback(async (response) => {
    if (googleSubmittingRef.current) return;
    googleSubmittingRef.current = true;
    setGoogleError("");
    setIsGoogleSubmitting(true);

    try {
      const data = await apiJson("/api/google-login/", {
        method: "POST",
        ...jsonBody({ credential: response.credential }),
      });

      if (!data.success) {
        throw new Error(data.error || "Logowanie przez Google nie powiodło się.");
      }

      setLoggedInUser(data.email);
      setIsAdmin(data.role === "admin");
      changePage("home");
    } catch (err) {
      console.error("GOOGLE LOGIN ERROR:", err);
      setGoogleError(err.message || "Nie udało się zalogować przez Google.");
    } finally {
      googleSubmittingRef.current = false;
      setIsGoogleSubmitting(false);
    }
  }, [changePage, setIsAdmin, setLoggedInUser]);

  // Inicjalizacja oficjalnego przycisku Google
  useEffect(() => {
    let cancelled = false;

    const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;

    if (!clientId) {
      setGoogleError(
        "Logowanie Google wymaga jeszcze konfiguracji Client ID."
      );
      return;
    }

    function initializeGoogle() {
      if (cancelled || !window.google?.accounts?.id) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleResponse,
      });

      if (googleButtonRef.current) {
        googleButtonRef.current.innerHTML = "";

        window.google.accounts.id.renderButton(
          googleButtonRef.current,
          {
            type: "standard",
            theme: "outline",
            size: "large",
            text: "continue_with",
            shape: "rectangular",
            logo_alignment: "left",
            width: 320,
          }
        );
      }
    }

    if (window.google?.accounts?.id) {
      initializeGoogle();
    } else {
      let script = document.getElementById("google-identity-services");

      if (!script) {
        script = document.createElement("script");
        script.id = "google-identity-services";
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      const handleScriptError = () => {
        if (!cancelled) {
          setGoogleError("Nie udało się załadować logowania Google.");
        }
      };
      script.addEventListener("load", initializeGoogle);
      script.addEventListener("error", handleScriptError);

      return () => {
        script.removeEventListener("load", initializeGoogle);
        script.removeEventListener("error", handleScriptError);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [handleGoogleResponse]);

  return (
    <main className="login-page">
      <div className="login-card">
        <img src={logo} alt="Fit Center logo" className="login-logo" />

        <h1>Witaj ponownie</h1>
        <p className="login-description">
          Zaloguj się do swojego konta Fit Center
        </p>

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label htmlFor="login-email">Adres e-mail</label>
            <input
              id="login-email"
              type="email"
              placeholder="twoj@email.pl"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="login-password">Hasło</label>
            <input
              id="login-password"
              type="password"
              placeholder="Wpisz hasło"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <div className="login-options">
            <label className="remember">
              <input type="checkbox" />
              Zapamiętaj mnie
            </label>

            <button type="button" className="forgot-password">
              Nie pamiętasz hasła?
            </button>
          </div>

          {error && (
            <p
              className="error-message"
              role="alert"
              style={{ color: "red", marginBottom: "1rem" }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Logowanie..." : "Zaloguj się"}
          </button>
        </form>

        <div className="separator">
          <span></span>
          <p>lub</p>
          <span></span>
        </div>

        <div
          className="google-login-container"
          style={{
            display: "flex",
            justifyContent: "center",
            width: "100%",
            minHeight: "44px",
          }}
        >
          <div ref={googleButtonRef}></div>
        </div>

        {isGoogleSubmitting && (
          <p className="login-description">
            Logowanie przez Google...
          </p>
        )}

        {googleError && (
          <p
            className="error-message"
            role="alert"
            style={{ color: "red", marginTop: "1rem" }}
          >
            {googleError}
          </p>
        )}

        <p className="register-text">
          Nie masz jeszcze konta?{" "}
          <button type="button" onClick={() => changePage("register")}>
            Zarejestruj się
          </button>
        </p>

        <button
          type="button"
          className="back-button"
          onClick={() => changePage("home")}
        >
          ← Powrót do strony głównej
        </button>
      </div>
    </main>
  );
}

export default LoginPage;
