
import { useEffect, useState } from "react";
import "./App.css";

import DietPage from "./pages/DietPage";
import TrainingPage from "./pages/TrainingPage";
import ProgressPage from "./pages/ProgressPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CaloriesPage from "./pages/CaloriesPage";
import MealsPage from "./pages/MealsPage";
import MacrosPage from "./pages/MacrosPage";
import BMIPage from "./pages/BMIPage";
import AdminPage from "./pages/AdminPage";

import ExercisesPage from "./pages/ExercisesPage";

import Header from "./components/Header";
import { apiJson } from "./api";

function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [page, setPage] = useState("home");
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  // Odtwórz stan logowania z trwałego cookie sesji po każdym uruchomieniu aplikacji.
  useEffect(() => {
    let active = true;
    apiJson("/api/session/")
      .then(data => {
        if (!active) return;
        setLoggedInUser(data.authenticated ? data.email : null);
        setIsAdmin(data.authenticated && data.role === "admin");
      })
      .catch(error => {
        if (!active) return;
        console.error("SESSION RESTORE ERROR:", error);
        setAuthError("Nie udało się sprawdzić sesji. Odśwież stronę.");
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => { active = false; };
  }, []);

  function changeTheme(mode) {
    setDarkMode(mode === "dark");
  }

  function changePage(newPage) {
    setPage(newPage);
    window.scrollTo(0, 0);
  }

  async function handleLogout() {
    setAuthError("");

    try {
      await apiJson("/api/logout/", { method: "POST" });
      setLoggedInUser(null);
      setIsAdmin(false);
      changePage("home");
    } catch (error) {
      console.error("LOGOUT ERROR:", error);
      setAuthError(error.message || "Nie udało się wylogować.");
    }
  }

  return (
    <div className={darkMode ? "app dark" : "app light"}>
      <Header
        darkMode={darkMode}
        changeTheme={changeTheme}
        changePage={changePage}
      />

      {authError && (
        <p role="alert" className="error-message">
          {authError}
        </p>
      )}

      {page === "home" && (
        <HomePage
          changePage={changePage}
          loggedInUser={loggedInUser}
          authLoading={authLoading}
          handleLogout={handleLogout}
          isAdmin={isAdmin}
        />
      )}

      {/* BMI */}
      {page === "bmi" && (
        <BMIPage changePage={changePage} />
      )}

      {/* DIETA */}
      {page === "diet" && (
        <DietPage changePage={changePage} />
      )}

      {page === "calories" && (
        <CaloriesPage changePage={changePage} />
      )}

      {page === "meals" && (
        <MealsPage changePage={changePage} />
      )}

      {page === "macros" && (
        <MacrosPage changePage={changePage} />
      )}

      {/* TRENING */}
      {page === "training" && (
        <TrainingPage changePage={changePage} />
      )}

      {page === "exercises" && (
        <ExercisesPage changePage={changePage} />
      )}

      {/* POSTĘPY */}
      {page === "progress" && (
        <ProgressPage changePage={changePage} />
      )}

      {/* LOGOWANIE */}
      {page === "login" && (
        <LoginPage
          changePage={changePage}
          setLoggedInUser={setLoggedInUser}
          setIsAdmin={setIsAdmin}
        />
      )}

      {/* ADMIN */}
      {page === "admin" && isAdmin && (
        <AdminPage changePage={changePage} />
      )}

      {/* REJESTRACJA */}
      {page === "register" && (
        <RegisterPage
          changePage={changePage}
          setLoggedInUser={setLoggedInUser}
        />
      )}
    </div>
  );
}


/* =========================
   STRONA GŁÓWNA
========================= */

function HomePage({ changePage, loggedInUser, authLoading, handleLogout, isAdmin }) {
  return (
    <>
      <main>
        <div className="title">
          <h1>TWÓJ PANEL FITNESS</h1>
          <p>Kontroluj trening, dietę i swoje postępy</p>
        </div>

        <div className="cards">

          {/* DIETA */}
          <div className="card">
            <div className="icon">🥗</div>
            <h2>Dieta</h2>
            <p>Kalorie</p>
            <p>Posiłki</p>
            <p>Makroskładniki</p>

            <button onClick={() => changePage("diet")}>
              Otwórz
            </button>
          </div>

          {/* TRENING */}
          <div className="card">
            <div className="icon">🏋️</div>
            <h2>Trening</h2>
            <p>Nowy trening i historia</p>
            <p>Katalog ćwiczeń</p>

            <button onClick={() => changePage("training")}>
              Otwórz
            </button>
          </div>

          {/* POSTĘPY */}
          <div className="card">
            <div className="icon">📈</div>
            <h2>Statystyki</h2>
            <p>Waga</p>
            <p>Rekordy</p>
            <p>Wykresy i analiza wyników</p>

            <button onClick={() => changePage("progress")}>
              Otwórz
            </button>
          </div>

          {/* ADMINISTRATOR — tylko dla kont z rolą admin */}
          {isAdmin && (
            <div className="card admin-home-card">
              <div className="icon">⚙️</div>
              <h2>Administrator</h2>
              <p>Użytkownicy i role</p>
              <p>Ćwiczenia i produkty</p>
              <p>Monitoring systemu</p>

              <button onClick={() => changePage("admin")}>
                Otwórz panel
              </button>
            </div>
          )}

        </div>
      </main>

      {/* LOGOWANIE I WYLOGOWYWANIE */}
      {authLoading ? (
        <div className="session-status" role="status">Sprawdzanie sesji...</div>
      ) : loggedInUser ? (
        <div
          style={{
            position: "fixed",
            bottom: "20px",
            left: "20px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            zIndex: 1000,
          }}
        >
          <span>Witaj, {loggedInUser}</span>

          <button
            className="login"
            onClick={handleLogout}
            style={{ position: "static" }}
          >
            <span>Wyloguj</span>
          </button>
        </div>
      ) : (
        <button
          className="login"
          onClick={() => changePage("login")}
        >
          👤
          <span>Zaloguj</span>
        </button>
      )}
    </>
  );
}

export default App;
