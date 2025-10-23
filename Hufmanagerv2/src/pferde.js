// HufManager v2 – pferde.js
// (komplett einfügen)

import { auth, db, storage } from "./firebase-config.js";
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  getDocs,
  orderBy,
  doc,
  deleteDoc,
} from "firebase/firestore";
import {
  ref as sRef,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";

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

// ---- Termin-Logik ----
function addWeeks(date, weeks) {
  const d = new Date(date);
  d.setDate(d.getDate() + weeks * 7);
  return d;
}
function formatDE(date) {
  return new Date(date).toLocaleDateString("de-DE");
}
function calcNextDates(startDate, intervalWeeks, count = 3) {
  const out = [];
  let d = new Date(startDate);
  for (let i = 0; i < count; i++) {
    d = addWeeks(i === 0 ? d : out[i - 1], intervalWeeks);
    out.push(new Date(d));
  }
  return out;
}

// ---- Pferd-Neu Seite ----
export async function renderHorseCreate(kid) {
  const app = document.getElementById("app");
  const todayIso = new Date().toISOString().slice(0, 10); // yyyy-mm-dd

  app.innerHTML = html`
    <div class="container narrow">
      <a class="link" href="#/kunde/${kid}">← Zurück zu Kunde</a>
      <h1>Neues Pferd anlegen</h1>

      <form id="horseForm" class="card form">
        <label>Name des Pferdes
          <input type="text" id="hName" required />
        </label>

        <label>Rasse
          <input type="text" id="hBreed" placeholder="z.B. Haflinger" />
        </label>

        <label>Geburtsjahr
          <input type="number" id="hBirthYear" value="2008" min="1950" max="2099" />
        </label>

        <label>Intervall (Wochen)
          <select id="hInterval">
            <option value="4">4 Wochen</option>
            <option value="6" selected>6 Wochen</option>
            <option value="8">8 Wochen</option>
            <option value="10">10 Wochen</option>
          </select>
        </label>

        <label>Geschlecht
          <select id="hGender">
            <option>Wallach</option>
            <option>Stute</option>
            <option>Hengst</option>
          </select>
        </label>

        <label>Nächster Termin am
          <input type="date" id="hNextDate" value="${todayIso}" />
        </label>

        <div class="muted" id="termPreview"></div>

        <label>Besonderheiten (z.B. Krankheiten, Verhalten)
          <textarea id="hNotes" rows="4"></textarea>
        </label>

        <label>Bild (optional)
          <input type="file" id="hImage" accept="image/*" />
        </label>

        <div class="row">
          <button type="submit" class="btn primary">Pferd speichern</button>
          <a class="btn" href="#/kunde/${kid}">Abbrechen</a>
        </div>
      </form>
    </div>
  `;

  const intervalSel = document.getElementById("hInterval");
  const dateInput = document.getElementById("hNextDate");
  const preview = document.getElementById("termPreview");

  function updatePreview() {
    const w = parseInt(intervalSel.value, 10);
    const start = dateInput.value;
    if (!start) {
      preview.textContent = "";
      return;
    }
    const arr = calcNextDates(start, w, 3).map((d) => formatDE(d));
    preview.textContent = `Nächster: ${formatDE(start)} +${w}W: ${arr[0]} +${w*2/ w === 0?0:2}W: ${arr[1]} +${w*3/ w === 0?0:3}W: ${arr[2]}`;
  }
  updatePreview();
  intervalSel.onchange = updatePreview;
  dateInput.onchange = updatePreview;

  document.getElementById("horseForm").onsubmit = async (e) => {
    e.preventDefault();
    const uid = uidOrThrow();

    const name = document.getElementById("hName").value.trim();
    if (!name) return alert("Bitte Name eingeben.");
    const breed = document.getElementById("hBreed").value.trim();
    const birthYear = parseInt(document.getElementById("hBirthYear").value || "0", 10);
    const intervalWeeks = parseInt(document.getElementById("hInterval").value, 10);
    const gender = document.getElementById("hGender").value;
    const nextDate = document.getElementById("hNextDate").value; // yyyy-mm-dd
    const notes = document.getElementById("hNotes").value.trim();
    const file = document.getElementById("hImage").files[0];

    // eqid (eindeutig) – einfache, lesbare ID:
    const eqid =
      "EQ" +
      new Date().toISOString().slice(2, 10).replace(/-/g, "") +
      "-" +
      Math.random().toString(36).slice(2, 6).toUpperCase();

    // optional: Bild hochladen
    let imageUrl = "";
    if (file) {
      const path = `users/${uid}/horses/${eqid}_${file.name}`;
      const r = sRef(storage, path);
      await uploadBytes(r, file);
      imageUrl = await getDownloadURL(r);
    }

    // nächste 3 Termine berechnen
    const nextDates = calcNextDates(nextDate, intervalWeeks, 3).map((d) =>
      d.toISOString()
    );

    // speichern (unter Kunde)
    const horsesCol = collection(db, "users", uid, "kunden", kid, "pferde");
    await addDoc(horsesCol, {
      kid,
      eqid,
      name,
      breed,
      birthYear,
      gender,
      intervalWeeks,
      nextDate, // erster Termin (String yyyy-mm-dd)
      nextDates, // ISO Strings
      imageUrl,
      notes,
      createdAt: serverTimestamp(),
    });

    navigate(`#/kunde/${kid}`);
  };
}

// ---- Liste/Anzeige der Pferde ----
export async function renderHorsesList(kid, containerId = "horsesList") {
  const wrap = document.getElementById(containerId);
  if (!wrap) return;

  const uid = uidOrThrow();
  const col = collection(db, "users", uid, "kunden", kid, "pferde");
  const snap = await getDocs(query(col, orderBy("createdAt", "asc")));

  if (snap.empty) {
    wrap.innerHTML = `<p class="muted">Noch keine Pferde.</p>`;
    return;
  }

  const list = [];
  snap.forEach((d) => {
    const h = d.data();
    list.push({ id: d.id, ...h });
  });

  wrap.innerHTML = list
    .map(
      (h) => html`
        <div class="horse-card card">
          <div class="horse-card__header">
            <strong>${h.name}</strong>
            <span class="muted">#${h.eqid}</span>
          </div>
          <div class="horse-card__body">
            ${
              h.imageUrl
                ? `<img src="${h.imageUrl}" alt="${h.name}" class="horse-img"/>`
                : ""
            }
            <div>Rasse: ${h.breed || "–"}</div>
            <div>Geburtsjahr: ${h.birthYear || "–"}</div>
            <div>Geschlecht: ${h.gender || "–"}</div>
            <div>Intervall: ${h.intervalWeeks} Wochen</div>
            <div>Nächste Termine: ${
              Array.isArray(h.nextDates) && h.nextDates.length
                ? h.nextDates
                    .slice(0, 3)
                    .map((d) => formatDE(d))
                    .join(" · ")
                : "-"
            }</div>
            ${h.notes ? `<div class="muted">${h.notes}</div>` : ""}
          </div>
          <div class="row">
            <button class="btn danger" data-del="${h.id}">Löschen</button>
          </div>
        </div>
      `
    )
    .join("");

  wrap.onclick = async (e) => {
    const del = e.target.getAttribute("data-del");
    if (!del) return;
    if (!confirm("Pferd wirklich löschen?")) return;
    await deleteDoc(doc(db, "users", uid, "kunden", kid, "pferde", del));
    await renderHorsesList(kid, containerId);
  };
}
