
import React, { useState, useEffect, useMemo } from "react";
import {
  Activity, ArrowLeft, ArrowRight, BookOpen, Check,
  CheckCircle2, Circle, Dumbbell, LogOut, Plus, Trash2, X
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "./supabase";

const todayISO = () => new Date().toLocaleDateString("sv-SE");

const prettyDate = (d) =>
  new Date(`${d}T12:00:00`).toLocaleDateString("sv-SE", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

const weekDays = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset * 7);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);

  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(d);
    x.setDate(d.getDate() + i);
    return x.toLocaleDateString("sv-SE");
  });
};

function App() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState("home");
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTask, setShowTask] = useState(false);
  const [showWorkout, setShowWorkout] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
const [polarBusy, setPolarBusy] = useState(false);
  const [polarSyncBusy, setPolarSyncBusy] = useState(false);
const [polarNotice, setPolarNotice] = useState("");
  const [concept2Busy, Busy] = useState(false);
const [concept2Notice, setConcept2Notice] = useState("");
  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session || !supabase) {
      setTasks([]);
      setWorkouts([]);
      setLoading(false);
      return;
    }

    loadData();
  }, [session]);

  async function loadData() {
    setLoading(true);

    const [t, w] = await Promise.all([
      supabase.from("planner_tasks").select("*").order("due_date", { ascending: true }),
      supabase.from("training_sessions").select("*").order("session_date", { ascending: false })
    ]);

    if (t.error) setNotice(t.error.message);
    else setTasks(t.data || []);

    if (w.error) setNotice(w.error.message);
    else setWorkouts(w.data || []);

    setLoading(false);
  }

  async function signIn(e) {
    e.preventDefault();
    setAuthBusy(true);
    setNotice("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    setNotice(error ? error.message : "Inloggad.");
    setAuthBusy(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setPage("home");
  }async function connectPolar() {
  setPolarBusy(true);
  setPolarNotice("");
alert("Startar anrop till Supabase");
  const { data, error } = await supabase.functions.invoke(
    "polar-connect",
    { method: "POST" }
  );
alert("Supabase svarade");
  setPolarBusy(false);

  if (error) {
    setPolarNotice(`Kunde inte starta Polar-anslutningen: ${error.message}`);
    return;
  }

  if (!data?.url) {
    setPolarNotice("Polar returnerade ingen anslutningsadress.");
    return;
  }

  window.location.href = data.url;
}
 
async function syncPolar() {
  setPolarSyncBusy(true);
  setPolarNotice("");

  const { data, error } = await supabase.functions.invoke(
    "polar-sync",
    { method: "POST" }
  );

  setPolarSyncBusy(false);

  if (error) {
    setPolarNotice(`Polar-synkroniseringen misslyckades: ${error.message}`);
    return;
  }

  const { data: refreshed, error: loadError } = await supabase
    .from("training_sessions")
    .select("*")
    .order("session_date", { ascending: false });

  if (!loadError) setWorkouts(refreshed || []);

  setPolarNotice(
    `Polar synkroniserat: ${data.imported} nya pass importerade, ${data.skipped} redan importerade.`
  );
}

async function syncConcept2() {
  setConcept2Busy(true);
  setConcept2Notice("");

  try {
    if (!supabase) {
      throw new Error("Supabase är inte konfigurerat.");
    }

    const { data, error } = await supabase.functions.invoke(
      "concept2-sync",
      { method: "POST" }
    );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(data?.message || "Okänt fel");
    }

    setConcept2Notice(
      `Concept2 klart! ${data.imported} nya pass importerades av ${data.totalFetched} hämtade. ${data.skippedExisting} redan importerade och ${data.matchedPolar} kopplades till Polar.`
    );
  } catch (error) {
    setConcept2Notice(
      `Concept2-fel: ${error.message || "Okänt fel"}`
    );
  } finally {
    setConcept2Busy(false);
  }
}

  async function addTask(task) {
    const row = { ...task, done: false };

    const { data, error } = await supabase
      .from("planner_tasks")
      .insert(row)
      .select()
      .single();

    if (error) {
      setNotice(error.message);
      return;
    }

    setTasks(v => [...v, data]);
    setShowTask(false);
  }

  async function toggleTask(task) {
    const { error } = await supabase
      .from("planner_tasks")
      .update({ done: !task.done })
      .eq("id", task.id);

    if (error) {
      setNotice(error.message);
      return;
    }

    setTasks(v =>
      v.map(x => x.id === task.id ? { ...x, done: !x.done } : x)
    );
  }

  async function deleteTask(task) {
    const { error } = await supabase
      .from("planner_tasks")
      .delete()
      .eq("id", task.id);

    if (error) {
      setNotice(error.message);
      return;
    }

    setTasks(v => v.filter(x => x.id !== task.id));
  }

  async function addWorkout(workout) {
    const { data, error } = await supabase
      .from("training_sessions")
      .insert(workout)
      .select()
      .single();

    if (error) {
      setNotice(error.message);
      return;
    }

    setWorkouts(v => [data, ...v]);
    setShowWorkout(false);
  }

  const todayTasks = tasks.filter(t => t.due_date === todayISO());
  const todayWorkouts = workouts.filter(w => w.session_date === todayISO());

  const doneCount = todayTasks.filter(t => t.done).length;
  const progress = todayTasks.length
    ? (doneCount / todayTasks.length) * 100
    : 0;

  const days = useMemo(() => weekDays(weekOffset), [weekOffset]);

  const weekLabel =
    `${new Date(`${days[0]}T12:00:00`).toLocaleDateString("sv-SE", {
      day: "numeric",
      month: "short"
    })} – ${new Date(`${days[6]}T12:00:00`).toLocaleDateString("sv-SE", {
      day: "numeric",
      month: "short"
    })}`;

  if (!isSupabaseConfigured) return <SetupScreen />;

  if (!session) {
    return (
      <main className="auth-wrap">
        <div className="auth-card">
          <div className="brand-mark">P</div>
          <p className="eyebrow">PERSONLIG DASHBOARD</p>
          <h1>Välkommen tillbaka.</h1>
          <p className="muted">Logga in för att öppna din privata planering.</p>

          <form onSubmit={signIn}>
            <label>
              E-post
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </label>

            <label>
              Lösenord
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </label>

            <button className="primary full" disabled={authBusy}>
              {authBusy ? "Loggar in…" : "Logga in"}
            </button>
          </form>

          {notice && <p className="notice">{notice}</p>}
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" onClick={() => setPage("home")}>
          <span className="brand-mark small">P</span>
          <span>PERSONAL<span className="brand-light"> / DASHBOARD</span></span>
        </a>

        <nav>
          <button
            className={page === "home" ? "nav active" : "nav"}
            onClick={() => setPage("home")}
          >
            Översikt
          </button>

          <button
            className={page === "training" ? "nav active" : "nav"}
            onClick={() => setPage("training")}
          >
            Träning
          </button>

          <button
            className={page === "school" ? "nav active" : "nav"}
            onClick={() => setPage("school")}
          >
            Skolarbete
          </button>
        </nav>

        <button className="icon-btn" title="Logga ut" onClick={signOut}>
          <LogOut size={17} />
        </button>
      </header>

      <main className="main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">{prettyDate(todayISO()).toUpperCase()}</p>
            <h1>
              {page === "home"
                ? "Din översikt"
                : page === "training"
                ? "Träning"
                : "Skolarbete"}
            </h1>
            <p className="muted">
              {page === "home"
                ? "En tydlig bild av dagen och det som väntar."
                : page === "training"
                ? "Planera, registrera och följ din utveckling."
                : "Håll koll på uppgifter, prov och deadlines."}
            </p>
          </div>

          <div className="heading-actions">
            <span className="live-dot" />
            <span className="muted small-text">Ditt privata arbetsutrymme</span>
          </div>
        </div>

        {notice && (
          <div className="notice-bar">
            {notice}
            <button onClick={() => setNotice("")}><X size={14} /></button>
          </div>
        )}

        {loading ? (
          <div className="empty">Laddar din planering…</div>
        ) : (
          <>
            {page === "home" && (
              <div className="dashboard-grid">

                <section className="panel today-panel">
                  <div className="panel-head">
                    <div>
                      <p className="eyebrow">DAGENS AKTIVITETER</p>
                      <h2>Dagens checklista</h2>
                    </div>
                    <span className="count-pill">
                      {doneCount}/{todayTasks.length} klara
                    </span>
                  </div>

                  <div className="progress">
                    <span style={{ width: `${progress}%` }} />
                  </div>

                  <p className="muted small-text">
                    {todayTasks.length
                      ? `${Math.round(progress)} % av dagens uppgifter avklarade`
                      : "Lägg till uppgifter för att följa dagens framsteg."}
                  </p>

                  {todayWorkouts.length > 0 && (
                    <div className="activity-section">
                      <p className="eyebrow">TRÄNING</p>

                      {todayWorkouts.map(w => (
                        <WorkoutRow
                          key={w.id}
                          workout={w}
                         open={() => {
  setSelectedWorkout(w);
  setPage("training");
}}
                        />
                      ))}
                    </div>
                  )}

                  <div className="activity-section">
                    <p className="eyebrow">UPPGIFTER</p>

                    {todayTasks.length ? (
                      todayTasks.map(t => (
                        <TaskRow
                          key={t.id}
                          task={t}
                          toggle={toggleTask}
                          remove={deleteTask}
                        />
                      ))
                    ) : (
                      <div className="empty compact">
                        <CheckCircle2 size={22} />
                        <span>Inga uppgifter inplanerade idag.</span>
                      </div>
                    )}
                  </div>

                  {todayWorkouts.length === 0 && (
                    <div className="empty compact">
                      <Activity size={20} />
                      <span>Inget träningspass registrerat för idag.</span>
                    </div>
                  )}

                  <div className="today-actions">
                    <button className="text-action" onClick={() => setShowTask(true)}>
                      <Plus size={16} /> Lägg till uppgift
                    </button>

                    <button className="text-action" onClick={() => setShowWorkout(true)}>
                      <Plus size={16} /> Lägg till träningspass
                    </button>
                  </div>
                </section>

                <section className="panel quick-panel">
                  <p className="eyebrow">SNABB NAVIGERING</p>
                  <h2>Vad vill du fokusera på?</h2>

                  <button className="feature-link" onClick={() => setPage("training")}>
                    <span className="feature-icon"><Dumbbell /></span>
                    <span>
                      <b>Träning</b>
                      <small>Pass, prestationer och utveckling</small>
                    </span>
                    <ArrowRight />
                  </button>

                  <button className="feature-link" onClick={() => setPage("school")}>
                    <span className="feature-icon"><BookOpen /></span>
                    <span>
                      <b>Skolarbete</b>
                      <small>Uppgifter, prov och planering</small>
                    </span>
                    <ArrowRight />
                  </button>
                </section>

                <section className="panel week-panel">
                  <div className="panel-head">
                    <div>
                      <p className="eyebrow">PLANERING</p>
                      <h2>Kommande dagar</h2>
                    </div>
                    <button className="subtle-btn" onClick={() => setWeekOffset(0)}>
                      Denna vecka
                    </button>
                  </div>

                  <WeekCalendar
                    days={days}
                    tasks={tasks}
                    workouts={workouts}
                    onPrev={() => setWeekOffset(x => x - 1)}
                    onNext={() => setWeekOffset(x => x + 1)}
                    label={weekLabel}
                  />
                </section>

                <section className="panel stats-panel">
                  <p className="eyebrow">TRÄNINGSHISTORIK</p>
                  <h2>Senaste passen</h2>

                  {workouts.slice(0, 4).length ? (
                    workouts.slice(0, 4).map(w => (
                    <div
  className="history-row"
  key={w.id}
 onClick={() => {
  setSelectedWorkout(w);
  setPage("training");
}}
  role="button"
  tabIndex={0}
  style={{ cursor: "pointer" }}
>
                        <span className="history-icon"><Activity size={16} /></span>
                        <span>
                          <b>{w.title}</b>
                          <small>
                            {w.session_date} · {w.kind === "strength" ? "Styrka" : "Kondition"}
                          </small>
                        </span>
                        <span className="muted">
                          {w.duration_minutes ? `${w.duration_minutes} min` : "—"}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="empty compact">
                      Dina registrerade pass visas här.
                    </div>
                  )}
                </section>
              </div>
            )}

            {page === "training" && (
              <div className="section-layout">
                <section className="panel">
                 <div className="panel-head">
  <div>
    <p className="eyebrow">TRÄNINGSLOGG</p>
    <h2>Planera och registrera</h2>
  </div>

  <div className="today-actions">
    <button
      className="secondary"
      onClick={connectPolar}
      disabled={polarBusy}
    >
      {polarBusy ? "Ansluter..." : "Anslut Polar"}
    </button>
<button
  className="secondary"
  onClick={syncPolar}
  disabled={polarSyncBusy || polarBusy}
>
  {polarSyncBusy ? "Synkroniserar..." : "Synka Polar"}
</button>
    <button
  className="secondary"
  onClick={() => {
  alert("Concept2-knappen fungerar!");
  syncConcept2();
}}
  disabled={concept2Busy}
>
  {concept2Busy ? "Synkroniserar..." : "Synka Concept2"}
</button>
    <button className="primary" onClick={() => setShowWorkout(true)}>
      <Plus size={16} /> Registrera pass
    </button>
  </div>
</div>
{concept2Notice && (
  <p className="notice">{concept2Notice}</p>
)}
{polarNotice && (
  <div className="notice-bar">{polarNotice}</div>
)}

                  <WeekCalendar
                    days={days}
                    tasks={tasks}
                    workouts={workouts}
                    onPrev={() => setWeekOffset(x => x - 1)}
                    onNext={() => setWeekOffset(x => x + 1)}
                    label={weekLabel}
                  />
                </section>

                <section className="panel">

{selectedWorkout ? (
  <div>
    <button
      className="secondary"
      onClick={() => setSelectedWorkout(null)}
    >
      <ArrowLeft size={16} /> Tillbaka till historiken
    </button>

    <p className="eyebrow">TRÄNINGSPASS</p>
    <h2>{selectedWorkout.title}</h2>

    <div className="history-row">
      <span>Datum</span>
      <b>{selectedWorkout.session_date}</b>
    </div>

    <div className="history-row">
      <span>Typ</span>
      <b>{selectedWorkout.kind === "strength" ? "Styrka" : "Kondition"}</b>
    </div>

    <div className="history-row">
      <span>Varaktighet</span>
      <b>
        {selectedWorkout.duration_minutes
          ? `${selectedWorkout.duration_minutes} min`
          : "—"}
      </b>
    </div>

    <div className="history-row">
      <span>Distans</span>
      <b>
        {selectedWorkout.distance_km
          ? `${selectedWorkout.distance_km} km`
          : "—"}
      </b>
    </div>
{selectedWorkout.details?.polar?.runningSplits?.length > 0 && (
  <div className="activity-section">
    <p className="eyebrow">KILOMETERTIDER</p>

    {selectedWorkout.details.polar.runningSplits.map((split, index) => {
      const minutes = Math.floor(split.paceSecondsPerKm / 60);
      const seconds = split.paceSecondsPerKm % 60;

      return (
        <div className="history-row" key={index}>
          <span>Km {split.kilometer}</span>
          <b>
            {minutes}:{String(seconds).padStart(2, "0")} min/km
          </b>
        </div>
      );
    })}
  </div>
)}
    <div className="history-row">
      <span>Anteckningar</span>
      <b>{selectedWorkout.notes || "Inga anteckningar"}</b>
    </div>

    {selectedWorkout.details?.polar?.exercises?.[0]?.statistics?.statistics
      ?.filter(stat => stat.type === "STATISTICS_TYPE_HEART_RATE")
      .map((stat, index) => (
        <div key={index} className="activity-section">
          <p className="eyebrow">PULSSTATISTIK</p>

          <div className="history-row">
            <span>Medelpuls</span>
            <b>{stat.avg ?? "—"} bpm</b>
          </div>

          <div className="history-row">
            <span>Maxpuls</span>
            <b>{stat.max ?? "—"} bpm</b>
          </div>

          <div className="history-row">
            <span>Minpuls</span>
            <b>{stat.min ?? "—"} bpm</b>
          </div>
        </div>
      ))}

  
{selectedWorkout.details?.polar?.exercises?.[0]?.zones
  ?.filter(zone => zone.type === "ZONE_TYPE_HEART_RATE")
  .map((zone, index) => {
    const totalTime = zone.zones.reduce(
      (sum, z) => sum + (z.inZone ?? 0),
      0
    );
    const highestZone = zone.zones.reduce(
  (highest, z, i) =>
    (z.inZone ?? 0) > 0 ? i + 1 : highest,
  0
);

const mostTimeZone = zone.zones.reduce(
  (best, z, i, arr) =>
    (z.inZone ?? 0) > (arr[best]?.inZone ?? 0) ? i : best,
  0
);

    return (
      <div key={index} className="activity-section">
        <p className="eyebrow">TID I PULSZONER</p>

<div className="zone-summary">
  <div className="zone-summary-card">
    <span>Total tid</span>
    <strong>
      {Math.floor(totalTime / 60000)} min
    </strong>
  </div>

  <div className="zone-summary-card">
    <span>Högsta zon</span>
    <strong>
      {highestZone > 0 ? `Zon ${highestZone}` : "—"}
    </strong>
  </div>

  <div className="zone-summary-card">
    <span>Mest tid i</span>
    <strong>
      {totalTime > 0 ? `Zon ${mostTimeZone + 1}` : "—"}
    </strong>
  </div>
</div>

        {zone.zones.map((z, i) => {
          const percentage = totalTime > 0
            ? ((z.inZone ?? 0) / totalTime) * 100
            : 0;

          return (
            <div className="zone-row" key={i}>
              <div className="zone-info">
                <span>
                  Zon {i + 1} ({z.lowerLimit}–{z.higherLimit} bpm)
                </span>
              <b>
  {z.inZone != null
    ? `${Math.floor(z.inZone / 60000)} min ${Math.floor((z.inZone % 60000) / 1000)} sek · ${Math.round(percentage)}%`
    : "—"}
</b>
              </div>

              <div className="zone-bar">
                <div
                  className={`zone-fill zone-${i + 1}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  })}

  </div>
) : (
  <>
    <p className="eyebrow">HISTORIK</p>
    <h2>Tidigare pass</h2>

    {workouts.length ? (
      workouts.map(w => (
        <div
          className="history-row"
          key={w.id}
          onClick={() => setSelectedWorkout(w)}
          role="button"
          tabIndex={0}
          style={{ cursor: "pointer" }}
        >
          <span className="history-icon"><Activity size={16} /></span>
          <span>
            <b>{w.title}</b>
            <small>
              {w.session_date} · {w.kind === "strength" ? "Styrka" : "Kondition"}
              {w.notes ? ` · ${w.notes}` : ""}
            </small>
          </span>
          <span className="muted">
            {w.duration_minutes ? `${w.duration_minutes} min` : "—"}
          </span>
        </div>
      ))
    ) : (
      <div className="empty">Du har inte registrerat några pass ännu.</div>
    )}
  </>
)}
</section>
</div>
)}

{page === "school" && (

              <div className="section-layout">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <p className="eyebrow">SKOLPLANERING</p>
                      <h2>Uppgifter och deadlines</h2>
                    </div>
                    <button className="primary" onClick={() => setShowTask(true)}>
                      <Plus size={16} /> Ny uppgift
                    </button>
                  </div>

                  {tasks.filter(t => t.category === "school").length ? (
                    tasks
                      .filter(t => t.category === "school")
                      .sort((a, b) => a.due_date.localeCompare(b.due_date))
                      .map(t => (
                        <TaskRow
                          key={t.id}
                          task={t}
                          toggle={toggleTask}
                          remove={deleteTask}
                        />
                      ))
                  ) : (
                    <div className="empty">
                      Inga skoluppgifter ännu. Lägg till en uppgift för att börja planera.
                    </div>
                  )}
                </section>

                <section className="panel">
                  <p className="eyebrow">VECKOÖVERSIKT</p>
                  <h2>Kommande dagar</h2>

                  <WeekCalendar
                    days={days}
                    tasks={tasks.filter(t => t.category === "school")}
                    workouts={[]}
                    onPrev={() => setWeekOffset(x => x - 1)}
                    onNext={() => setWeekOffset(x => x + 1)}
                    label={weekLabel}
                  />
                </section>
              </div>
            )}
          </>
        )}
      </main>

      {showTask && (
        <TaskModal
          close={() => setShowTask(false)}
          save={addTask}
        />
      )}

      {showWorkout && (
        <WorkoutModal
          close={() => setShowWorkout(false)}
          save={addWorkout}
        />
      )}
    </div>
  );
}

function TaskRow({ task, toggle, remove }) {
  return (
    <div className={`task-row ${task.done ? "is-done" : ""}`}>
      <button className="check-btn" onClick={() => toggle(task)}>
        {task.done ? <CheckCircle2 size={19} /> : <Circle size={19} />}
      </button>

      <span className="task-main">
        <b>{task.title}</b>
        <small>
          {task.category === "school" ? "Skola" : "Övrigt"} · {task.due_date}
        </small>
      </span>

      <span className={`tag ${task.category}`}>
        {task.category === "school" ? "SKOLA" : "ÖVRIGT"}
      </span>

      <button
        className="delete-btn"
        title="Ta bort"
        onClick={() => remove(task)}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

function WorkoutRow({ workout, open }) {
  return (
    <button className="workout-today-row" onClick={open}>
      <span className="history-icon"><Activity size={17} /></span>

      <span className="task-main">
        <b>{workout.title}</b>
        <small>
          {workout.kind === "strength" ? "Styrketräning" : "Kondition"}
          {workout.duration_minutes ? ` · ${workout.duration_minutes} min` : ""}
          {workout.distance_km ? ` · ${workout.distance_km} km` : ""}
        </small>
      </span>

      <span className="tag training-tag">PLANERAT</span>
      <ArrowRight size={16} />
    </button>
  );
}

function WeekCalendar({ days, tasks, workouts, onPrev, onNext, label }) {
  return (
    <div className="calendar">
      <div className="calendar-head">
        <b>{label}</b>
        <div>
          <button className="icon-btn" onClick={onPrev}><ArrowLeft size={15} /></button>
          <button className="icon-btn" onClick={onNext}><ArrowRight size={15} /></button>
        </div>
      </div>

      <div className="week-grid">
        {days.map((d, i) => {
          const date = new Date(`${d}T12:00:00`);
          const isToday = d === todayISO();
          const dayTasks = tasks.filter(t => t.due_date === d);
          const dayWorkouts = workouts.filter(w => w.session_date === d);

          return (
            <div className={`day-cell ${isToday ? "today" : ""}`} key={d}>
              <span className="day-name">
                {["MÅN", "TIS", "ONS", "TOR", "FRE", "LÖR", "SÖN"][i]}
              </span>
              <b className="day-number">{date.getDate()}</b>
              <div className="day-markers">
                {dayTasks.length > 0 && <i className="school-dot" />}
                {dayWorkouts.length > 0 && <i className="training-dot" />}
              </div>
              <small>{dayTasks.length + dayWorkouts.length || ""}</small>
            </div>
          );
        })}
      </div>

      <div className="calendar-legend">
        <span><i className="school-dot" /> Skola/uppgifter</span>
        <span><i className="training-dot" /> Träning</span>
      </div>
    </div>
  );
}

function TaskModal({ close, save }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState("school");

  return (
    <Modal title="Lägg till uppgift" close={close}>
      <form onSubmit={e => {
        e.preventDefault();
        save({ title, due_date: date, category });
      }}>
        <label>
          Vad ska göras?
          <input
            autoFocus
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
            placeholder="Ex. Plugga inför prov"
          />
        </label>

        <label>
          Datum
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            required
          />
        </label>

        <label>
          Område
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="school">Skolarbete</option>
            <option value="personal">Övrigt</option>
          </select>
        </label>

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={close}>Avbryt</button>
          <button className="primary">Spara uppgift</button>
        </div>
      </form>
    </Modal>
  );
}

function WorkoutModal({ close, save }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayISO());
  const [kind, setKind] = useState("strength");
  const [duration, setDuration] = useState("");
  const [distance, setDistance] = useState("");
  const [notes, setNotes] = useState("");

  return (
    <Modal title="Registrera träningspass" close={close}>
      <form onSubmit={e => {
        e.preventDefault();
        save({
          title,
          session_date: date,
          kind,
          duration_minutes: duration ? Number(duration) : null,
          distance_km: distance ? Number(distance) : null,
          notes
        });
      }}>
        <label>
          Passets namn
          <input
            autoFocus
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
            placeholder="Ex. Underkropp eller distans"
          />
        </label>

        <div className="form-grid">
          <label>
            Datum
            <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
          </label>
          <label>
            Typ
            <select value={kind} onChange={e => setKind(e.target.value)}>
              <option value="strength">Styrka</option>
              <option value="cardio">Kondition</option>
            </select>
          </label>
        </div>

        <div className="form-grid">
          <label>
            Varaktighet (min)
            <input
              type="number"
              min="0"
              value={duration}
              onChange={e => setDuration(e.target.value)}
              placeholder="60"
            />
          </label>
          <label>
            Distans (km)
            <input
              type="number"
              min="0"
              step="0.01"
              value={distance}
              onChange={e => setDistance(e.target.value)}
              placeholder="10"
            />
          </label>
        </div>

        <label>
          Anteckningar
          <input
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Tempo, puls, övningar…"
          />
        </label>

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={close}>Avbryt</button>
          <button className="primary">Spara pass</button>
        </div>
      </form>
    </Modal>
  );
}

function Modal({ title, close, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>
        <div className="panel-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={close}><X size={17} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function SetupScreen() {
  return (
    <main className="auth-wrap">
      <div className="auth-card setup-card">
        <div className="brand-mark">P</div>
        <p className="eyebrow">FÖRSTA INSTALLATIONEN</p>
        <h1>Din dashboard börjar här.</h1>
        <p className="muted">
          Projektet är förberett för ett privat konto och molnlagring med Supabase.
          Följ installationsguiden i README för att koppla databasen.
        </p>
        <div className="setup-steps">
          <div><b>01</b><span>Skapa ett Supabase-projekt</span></div>
          <div><b>02</b><span>Kör databasens SQL-schema</span></div>
          <div><b>03</b><span>Lägg in projektets URL och anon-nyckel i .env</span></div>
          <div><b>04</b><span>Skapa ditt enda användarkonto i Supabase Auth</span></div>
        </div>
        <p className="notice">Ingen data sparas innan Supabase har kopplats in.</p>
      </div>
    </main>
  );
}

export default App;
