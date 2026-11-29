import { useCallback, useEffect, useMemo, useState } from "react";
import logo from "../ikonka.png";
import { apiJson, jsonBody } from "../api";

const emptyExercise = { name: "", target_muscle: "", equipment_type: "" };
const emptyFood = { name: "", brand: "", calories: "", protein: "", carbs: "", fats: "" };

function AdminPage({ changePage }) {
  const [tab, setTab] = useState("dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [foods, setFoods] = useState([]);
  const [logs, setLogs] = useState([]);
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [exerciseForm, setExerciseForm] = useState(emptyExercise);
  const [foodForm, setFoodForm] = useState(emptyFood);
  const [saving, setSaving] = useState(false);

  const request = useCallback(async (url, options) => {
    const data = await apiJson(url, options);
    if (data?.success === false) throw new Error(data.error || "Operacja nie powiodła się.");
    return data;
  }, []);

  const loadDashboard = useCallback(async () => {
    const data = await request("/api/admin/dashboard/");
    setDashboard(data);
    setHealth(await request("/api/admin/health/"));
  }, [request]);

  const loadUsers = useCallback(async () => setUsers((await request("/api/admin/users/")).users || []), [request]);
  const loadExercises = useCallback(async () => setExercises((await request("/api/admin/exercises/")).exercises || []), [request]);
  const loadFoods = useCallback(async () => setFoods((await request("/api/admin/foods/")).foods || []), [request]);
  const loadLogs = useCallback(async () => setLogs((await request("/api/admin/logs/")).logs || []), [request]);

  useEffect(() => {
    setError("");
    Promise.all([loadDashboard(), loadUsers(), loadExercises(), loadFoods(), loadLogs()])
      .catch(err => setError(err.message || "Nie udało się załadować panelu administratora."));
  }, [loadDashboard, loadExercises, loadFoods, loadLogs, loadUsers]);

  useEffect(() => {
    setSearch("");
    if (tab === "dashboard") loadDashboard().catch(err => setError(err.message));
    if (tab === "users") loadUsers().catch(err => setError(err.message));
    if (tab === "exercises") loadExercises().catch(err => setError(err.message));
    if (tab === "foods") loadFoods().catch(err => setError(err.message));
    if (tab === "logs") loadLogs().catch(err => setError(err.message));
  }, [tab, loadDashboard, loadExercises, loadFoods, loadLogs, loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase().trim();
    return q ? users.filter(u => u.email.toLowerCase().includes(q)) : users;
  }, [users, search]);

  const filteredExercises = useMemo(() => {
    const q = search.toLowerCase().trim();
    return q ? exercises.filter(e => (e.name + " " + e.target_muscle + " " + e.equipment_type).toLowerCase().includes(q)) : exercises;
  }, [exercises, search]);

  const filteredFoods = useMemo(() => {
    const q = search.toLowerCase().trim();
    return q ? foods.filter(f => (f.name + " " + f.brand).toLowerCase().includes(q)) : foods;
  }, [foods, search]);

  const flash = message => {
    setNotice(message);
    setTimeout(() => setNotice(""), 2600);
  };

  async function saveUser(user) {
    try {
      await request("/api/admin/users/", {
        method: "PUT",
        ...jsonBody({ id: user.id, role: user.role, is_active: user.is_active })
      });
      await loadUsers();
      flash("Użytkownik został zaktualizowany.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteUser(user) {
    if (!window.confirm("Usunąć konto " + user.email + " wraz z jego danymi?")) return;
    try {
      await request("/api/admin/users/", {
        method: "DELETE",
        ...jsonBody({ id: user.id })
      });
      await loadUsers();
      await loadDashboard();
      flash("Konto zostało usunięte.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveExercise(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await request("/api/admin/exercises/", {
        method: "POST",
        ...jsonBody(exerciseForm)
      });
      setExerciseForm(emptyExercise);
      await loadExercises();
      await loadDashboard();
      flash("Ćwiczenie dodane.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function editExercise(item) {
    const name = window.prompt("Nazwa ćwiczenia", item.name);
    if (name === null) return;
    const target_muscle = window.prompt("Grupa mięśniowa", item.target_muscle);
    if (target_muscle === null) return;
    const equipment_type = window.prompt("Sprzęt", item.equipment_type);
    if (equipment_type === null) return;
    try {
      await request("/api/admin/exercises/", {
        method: "PUT",
        ...jsonBody({ id: item.id, name, target_muscle, equipment_type })
      });
      await loadExercises();
      flash("Ćwiczenie zaktualizowane.");
    } catch (err) { setError(err.message); }
  }

  async function deleteExercise(item) {
    if (!window.confirm("Usunąć ćwiczenie „" + item.name + "”?")) return;
    try {
      await request("/api/admin/exercises/", { method: "DELETE", ...jsonBody({ id: item.id }) });
      await loadExercises();
      await loadDashboard();
      flash("Ćwiczenie usunięte.");
    } catch (err) { setError(err.message); }
  }

  async function saveFood(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await request("/api/admin/foods/", {
        method: "POST",
        ...jsonBody(foodForm)
      });
      setFoodForm(emptyFood);
      await loadFoods();
      await loadDashboard();
      flash("Produkt dodany.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function editFood(item) {
    const name = window.prompt("Nazwa produktu", item.name);
    if (name === null) return;
    const brand = window.prompt("Marka", item.brand);
    if (brand === null) return;
    const calories = window.prompt("kcal / 100 g", item.calories);
    if (calories === null) return;
    const protein = window.prompt("Białko / 100 g", item.protein);
    if (protein === null) return;
    const carbs = window.prompt("Węglowodany / 100 g", item.carbs);
    if (carbs === null) return;
    const fats = window.prompt("Tłuszcze / 100 g", item.fats);
    if (fats === null) return;
    try {
      await request("/api/admin/foods/", {
        method: "PUT",
        ...jsonBody({ id: item.id, name, brand, calories, protein, carbs, fats })
      });
      await loadFoods();
      flash("Produkt zaktualizowany.");
    } catch (err) { setError(err.message); }
  }

  async function deleteFood(item) {
    if (!window.confirm("Usunąć produkt „" + item.name + "”?")) return;
    try {
      await request("/api/admin/foods/", { method: "DELETE", ...jsonBody({ id: item.id }) });
      await loadFoods();
      await loadDashboard();
      flash("Produkt usunięty.");
    } catch (err) { setError(err.message); }
  }

  if (!dashboard) {
    return (
      <main className="admin-page">
        {error ? (
          <div className="admin-alert error">
            <strong>Nie udało się załadować panelu administratora.</strong>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Odśwież</button>
            <button onClick={() => changePage("home")}>← Strona główna</button>
          </div>
        ) : (
          <div className="admin-loading">Ładowanie panelu administratora...</div>
        )}
      </main>
    );
  }

  const s = dashboard.stats;

  return (
    <main className="admin-page">
      <button className="page-back admin-back" onClick={() => changePage("home")}>← Strona główna</button>

      <section className="admin-hero">
        <div className="admin-brand">
          <img src={logo} alt="Fit Center" />
          <div>
            <span>FIT CENTER / ADMIN</span>
            <h1>Panel administratora</h1>
            <p>Zarządzaj użytkownikami, katalogami i stanem aplikacji.</p>
          </div>
        </div>
        <div className="admin-health">
          <span className={health?.database === "ok" ? "health-dot ok" : "health-dot"}></span>
          Baza danych {health?.database === "ok" ? "OK" : "BŁĄD"}
        </div>
      </section>

      {error && <div className="admin-alert error">{error}<button onClick={() => setError("")}>×</button></div>}
      {notice && <div className="admin-alert success">{notice}</div>}

      <nav className="admin-tabs">
        {[
          ["dashboard", "Dashboard"],
          ["users", "Użytkownicy"],
          ["exercises", "Ćwiczenia"],
          ["foods", "Produkty"],
          ["logs", "Aktywność"]
        ].map(([key, label]) => (
          <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>
        ))}
      </nav>

      {tab === "dashboard" && (
        <>
          <div className="admin-kpis">
            <Kpi label="Użytkownicy" value={s.users} note={s.active_users + " aktywnych"} />
            <Kpi label="Treningi" value={s.workouts} note={s.sets + " serii"} />
            <Kpi label="Objętość" value={Math.round(s.volume).toLocaleString("pl-PL") + " kg"} note="łączny ciężar × powtórzenia" />
            <Kpi label="Pomiary" value={s.measurements} note="zapisanych pomiarów" />
            <Kpi label="Posiłki" value={s.meals} note={s.foods + " produktów w katalogu"} />
            <Kpi label="Ćwiczenia" value={s.exercises} note={s.admins + " administratorów"} />
          </div>

          <div className="admin-grid-two">
            <section className="admin-panel">
              <div className="admin-panel-title"><div><span>REJESTRACJE</span><h2>Ostatnie 14 dni</h2></div></div>
              <MiniBars data={dashboard.registrations.slice().reverse()} />
            </section>

            <section className="admin-panel">
              <div className="admin-panel-title"><div><span>POPULARNOŚĆ</span><h2>Najczęściej używane ćwiczenia</h2></div></div>
              <div className="admin-ranking">
                {dashboard.popular_exercises.length ? dashboard.popular_exercises.map((item, index) => (
                  <div className="admin-rank" key={item.name}><b>{index + 1}</b><span>{item.name}</span><strong>{item.uses}</strong></div>
                )) : <Empty text="Brak danych treningowych." />}
              </div>
            </section>
          </div>

          <section className="admin-panel">
            <div className="admin-panel-title"><div><span>SYSTEM</span><h2>Ostatnia aktywność administracyjna</h2></div><button onClick={() => setTab("logs")}>Pełne logi</button></div>
            <LogTable logs={dashboard.logs} />
          </section>
        </>
      )}

      {tab === "users" && (
        <AdminSection title="Użytkownicy" subtitle="Konta, role, aktywność i zarządzanie dostępem.">
          <Search value={search} onChange={setSearch} placeholder="Szukaj po e-mailu..." />
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Użytkownik</th><th>Rola</th><th>Status</th><th>Treningi</th><th>Pomiary</th><th>Posiłki</th><th>Akcje</th></tr></thead>
              <tbody>
                {filteredUsers.map(user => (
                  <tr key={user.id}>
                    <td><strong>{user.email}</strong><small>#{user.id}</small></td>
                    <td><select value={user.role} onChange={e => setUsers(prev => prev.map(x => x.id === user.id ? {...x, role: e.target.value} : x))}><option value="user">user</option><option value="admin">admin</option></select></td>
                    <td><select value={user.is_active ? "active" : "blocked"} onChange={e => setUsers(prev => prev.map(x => x.id === user.id ? {...x, is_active: e.target.value === "active"} : x))}><option value="active">Aktywne</option><option value="blocked">Zablokowane</option></select></td>
                    <td>{user.workouts}</td><td>{user.measurements}</td><td>{user.meals}</td>
                    <td className="admin-actions"><button onClick={() => saveUser(user)}>Zapisz</button><button className="danger" onClick={() => deleteUser(user)}>Usuń</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filteredUsers.length && <Empty text="Nie znaleziono użytkowników." />}
          </div>
        </AdminSection>
      )}

      {tab === "exercises" && (
        <AdminSection title="Katalog ćwiczeń" subtitle="Wspólny katalog wykorzystywany przez wszystkich użytkowników.">
          <form className="admin-form-grid" onSubmit={saveExercise}>
            <input placeholder="Nazwa ćwiczenia" value={exerciseForm.name} onChange={e => setExerciseForm({...exerciseForm, name: e.target.value})} required />
            <input placeholder="Grupa mięśniowa" value={exerciseForm.target_muscle} onChange={e => setExerciseForm({...exerciseForm, target_muscle: e.target.value})} />
            <input placeholder="Sprzęt" value={exerciseForm.equipment_type} onChange={e => setExerciseForm({...exerciseForm, equipment_type: e.target.value})} />
            <button type="submit" disabled={saving}>{saving ? "Zapisywanie..." : "Dodaj ćwiczenie"}</button>
          </form>
          <Search value={search} onChange={setSearch} placeholder="Szukaj ćwiczenia..." />
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Nazwa</th><th>Mięśnie</th><th>Sprzęt</th><th>Akcje</th></tr></thead><tbody>
            {filteredExercises.map(item => <tr key={item.id}><td><strong>{item.name}</strong><small>#{item.id}</small></td><td>{item.target_muscle || "—"}</td><td>{item.equipment_type || "—"}</td><td className="admin-actions"><button onClick={() => editExercise(item)}>Edytuj</button><button className="danger" onClick={() => deleteExercise(item)}>Usuń</button></td></tr>)}
          </tbody></table>{!filteredExercises.length && <Empty text="Brak ćwiczeń." />}</div>
        </AdminSection>
      )}

      {tab === "foods" && (
        <AdminSection title="Katalog produktów" subtitle="Wartości odżywcze używane w module diety.">
          <form className="admin-form-grid food-form" onSubmit={saveFood}>
            <input placeholder="Nazwa produktu" value={foodForm.name} onChange={e => setFoodForm({...foodForm, name: e.target.value})} required />
            <input placeholder="Marka" value={foodForm.brand} onChange={e => setFoodForm({...foodForm, brand: e.target.value})} />
            <input type="number" min="0" step="0.1" placeholder="kcal / 100 g" value={foodForm.calories} onChange={e => setFoodForm({...foodForm, calories: e.target.value})} required />
            <input type="number" min="0" step="0.1" placeholder="Białko / 100 g" value={foodForm.protein} onChange={e => setFoodForm({...foodForm, protein: e.target.value})} required />
            <input type="number" min="0" step="0.1" placeholder="Węgle / 100 g" value={foodForm.carbs} onChange={e => setFoodForm({...foodForm, carbs: e.target.value})} required />
            <input type="number" min="0" step="0.1" placeholder="Tłuszcz / 100 g" value={foodForm.fats} onChange={e => setFoodForm({...foodForm, fats: e.target.value})} required />
            <button type="submit" disabled={saving}>{saving ? "Zapisywanie..." : "Dodaj produkt"}</button>
          </form>
          <Search value={search} onChange={setSearch} placeholder="Szukaj produktu lub marki..." />
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Produkt</th><th>Marka</th><th>kcal</th><th>Białko</th><th>Węgle</th><th>Tłuszcz</th><th>Akcje</th></tr></thead><tbody>
            {filteredFoods.map(item => <tr key={item.id}><td><strong>{item.name}</strong><small>#{item.id}</small></td><td>{item.brand || "—"}</td><td>{item.calories}</td><td>{item.protein} g</td><td>{item.carbs} g</td><td>{item.fats} g</td><td className="admin-actions"><button onClick={() => editFood(item)}>Edytuj</button><button className="danger" onClick={() => deleteFood(item)}>Usuń</button></td></tr>)}
          </tbody></table>{!filteredFoods.length && <Empty text="Brak produktów." />}</div>
        </AdminSection>
      )}

      {tab === "logs" && (
        <AdminSection title="Aktywność administracyjna" subtitle="Ostatnie operacje wykonane z panelu administratora.">
          <LogTable logs={logs} full />
        </AdminSection>
      )}
    </main>
  );
}

function Kpi({ label, value, note }) {
  return <div className="admin-kpi"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

function AdminSection({ title, subtitle, children }) {
  return <section className="admin-section"><div className="admin-section-heading"><div><span>FIT CENTER / ADMIN</span><h2>{title}</h2><p>{subtitle}</p></div></div>{children}</section>;
}

function Search({ value, onChange, placeholder }) {
  return <div className="admin-search"><input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} /><span>⌕</span></div>;
}

function Empty({ text }) {
  return <div className="admin-empty">{text}</div>;
}

function MiniBars({ data }) {
  if (!data.length) return <Empty text="Brak rejestracji." />;
  const max = Math.max(...data.map(x => x.count), 1);
  return <div className="admin-mini-bars">{data.map(item => <div className="admin-mini-bar" key={item.date} title={item.date + ": " + item.count}><div style={{height: Math.max(8, item.count / max * 100) + "%"}}></div><small>{item.date.slice(5)}</small></div>)}</div>;
}

function LogTable({ logs, full = false }) {
  if (!logs?.length) return <Empty text="Brak aktywności administracyjnej." />;
  return <div className="admin-table-wrap"><table className="admin-table admin-log-table"><thead><tr><th>Data</th><th>Akcja</th><th>Obiekt</th><th>Szczegóły</th>{full && <th>Administrator</th>}</tr></thead><tbody>{logs.map(log => <tr key={log.id || log.created_at + log.action}><td>{new Date(log.created_at).toLocaleString("pl-PL")}</td><td><span className="admin-action-badge">{log.action}</span></td><td>{log.entity}{log.entity_id ? " #" + log.entity_id : ""}</td><td>{log.details || "—"}</td>{full && <td>{log.actor || "system"}</td>}</tr>)}</tbody></table></div>;
}

export default AdminPage;
