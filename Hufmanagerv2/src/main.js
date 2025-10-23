// HufManager v2 – main.js (Router + Seiten + Pferde-Integration)
// (komplett einfügen)

import "./style.css";
import { auth, db } from "./firebase-config.js";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  deleteDoc,
} from "firebase/firestore";

import { renderHorseCreate, renderHorsesList } from "./pferde.js";

const app = document.getElementById("app");

// ---------- Utilities ----------
function html(strings, ...values) {
  return strings.reduce((acc, s, i) => acc + s + (values[i] ?? ""), "");
}
function navigate(hash) {
  window.location.hash = hash;
}
function uidOrThrow() {
  const u = auth.currentUser;
  if (!u) throw new Error("Nicht eingeloggt");
  return u.uid;
}

// ---------- Seiten ----------

async function pageLogin() {
  app.innerHTML = html`
    <div class="container narrow">
      <h1>Login zum HufManager</h1>
      <form id="loginForm" class="card form">
        <label>E-Mail <input type="email" id="loginEmail" required /></label>
        <label>Passwort <input type="password" id="loginPass" required /></label>
        <button type="submit" class="btn primary">Einloggen</button>
      </form>
      <p>Noch keinen Account? <a id="toRegister" href="#">Jetzt registrieren</a></p>
    </div>
  `;
  document.getElementById("toRegister").onclick = (e) => {
    e.preventDefault();
    navigate("#/register");
  };
  document.getElementById("loginForm").onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const pass = document.getElementById("loginPass").value;
    try {
      await signInWithEmailAndPassword(auth, email, pass);
      navigate("#/dashboard");
    } catch (err) {
      alert(`Fehler beim Login: ${err.message}`);
    }
  };
}

async function pageRegister() {
  app.innerHTML = html`
    <div class="container narrow">
      <h1>Neues Konto erstellen</h1>
      <form id="regForm" class="card form">
        <label>E-Mail <input type="email" id="regEmail" required /></label>
        <label>Passwort <input type="password" id="regPass" required /></label>
        <button type="submit" class="btn primary">Registrieren</button>
      </form>
      <p>Schon ein Konto? <a id="toLogin" href="#">Zum Login</a></p>
    </div>
  `;
  document.getElementById("toLogin").onclick = (e) => {
    e.preventDefault();
    navigate("#/login");
  };
  document.getElementById("regForm").onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById("regEmail").value.trim();
    const pass = document.getElementById("regPass").value;
    try {
      await createUserWithEmailAndPassword(auth, email, pass);
      navigate("#/dashboard");
    } catch (err) {
      alert(`Fehler bei Registrierung: ${err.message}`);
    }
  };
}

async function pageDashboard() {
  const user = auth.currentUser;
  app.innerHTML = html`
    <div class="container">
      <header class="page-header">
        <h1>HufManager</h1>
        <div class="spacer"></div>
        <button id="logoutBtn" class="btn">Abmelden</button>
      </header>

      <section class="card">
        <h2>Meine Kunden</h2>
        <button id="newCustomer" class="btn primary">Neuen Kunden anlegen</button>
        <div id="customers" class="grid"></div>
      </section>
    </div>
  `;

  document.getElementById("logoutBtn").onclick = () => signOut(auth);

  // Kunden laden
  const customersWrap = document.getElementById("customers");
  const qref = collection(db, "users", user.uid, "kunden");
  const snap = await getDocs(query(qref, orderBy("createdAt", "asc")));
  customersWrap.innerHTML = "";
  snap.forEach((d) => {
    const data = d.data();
    const el = document.createElement("div");
    el.className = "card";
    el.innerHTML = html`
      <strong>${data.vorname || ""} ${data.nachname || ""}</strong>
      <div class="muted">${data.ort || ""}</div>
      <div class="row">
        <button class="btn" data-open="${d.id}">Öffnen</button>
        <button class="btn danger" data-del="${d.id}">Löschen</button>
      </div>
    `;
    customersWrap.appendChild(el);
  });

  customersWrap.onclick = async (e) => {
    const id = e.target.getAttribute("data-open");
    if (id) return navigate(`#/kunde/${id}`);
    const del = e.target.getAttribute("data-del");
    if (del && confirm("Kunden wirklich löschen?")) {
      await deleteDoc(doc(db, "users", user.uid, "kunden", del));
      pageDashboard();
    }
  };

  document.getElementById("newCustomer").onclick = async () => {
    const vorname = prompt("Vorname?");
    if (!vorname) return;
    const nachname = prompt("Nachname?") || "";
    const ort = prompt("Ort?") || "";
    const ref = await addDoc(collection(db, "users", uidOrThrow(), "kunden"), {
      vorname,
      nachname,
      ort,
      createdAt: serverTimestamp(),
    });
    navigate(`#/kunde/${ref.id}`);
  };
}

async function pageCustomer(kid) {
  const uid = uidOrThrow();
  const docRef = doc(db, "users", uid, "kunden", kid);
  const d = await getDoc(docRef);
  if (!d.exists()) {
    app.innerHTML = `<div class="container narrow"><p>Kunde nicht gefunden.</p></div>`;
    return;
  }
  const k = d.data();

  app.innerHTML = html`
    <div class="container">
      <header class="page-header">
        <a class="link" href="#/dashboard">← Zurück zum Dashboard</a>
        <div class="spacer"></div>
        <button id="logoutBtn" class="btn">Abmelden</button>
      </header>

      <section class="card">
        <h1>${k.vorname || ""} ${k.nachname || ""}</h1>
        <div class="muted">${k.email || ""}</div>
      </section>

      <section class="card">
        <div class="row">
          <h2>Pferde</h2>
          <div class="spacer"></div>
          <button id="newHorse" class="btn primary">Neues Pferd anlegen</button>
        </div>
        <div id="horsesList"></div>
      </section>
    </div>
  `;

  document.getElementById("logoutBtn").onclick = () => signOut(auth);
  document.getElementById("newHorse").onclick = () => navigate(`#/pferd-neu/${kid}`);

  // Liste rendern
  await renderHorsesList(kid, "horsesList");
}

// ---------- Router ----------
async function route() {
  const hash = window.location.hash || "#/dashboard";
  const user = auth.currentUser;

  // ungeschützte Seiten
  if (hash.startsWith("#/login")) return pageLogin();
  if (hash.startsWith("#/register")) return pageRegister();

  // ab hier nur mit Login
  if (!user) return pageLogin();

  if (hash === "#/" || hash.startsWith("#/dashboard")) return pageDashboard();

  // Kunde
  if (hash.startsWith("#/kunde/")) {
    const kid = hash.split("/")[2];
    return pageCustomer(kid);
  }

  // Pferd neu
  if (hash.startsWith("#/pferd-neu/")) {
    const kid = hash.split("/")[2];
    return renderHorseCreate(kid);
  }

  // Fallback
  return pageDashboard();
}

window.addEventListener("hashchange", route);
onAuthStateChanged(auth, route);
