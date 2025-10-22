import './style.css'
import { auth, db } from './firebase-config.js';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc, collection, onSnapshot, query, addDoc } from "firebase/firestore";

const app = document.querySelector('#app');

// --- SEITE 1: LOGIN (unverändert) ---
function showLoginPage() {
  app.innerHTML = `
    <form id="login-form">
      <h1>Login zum HufManager</h1>
      <label for="login-email">E-Mail</label>
      <input type="email" id="login-email" placeholder="deine@email.de" required>
      <label for="login-password">Passwort</label>
      <input type="password" id="login-password" required>
      <button type="submit">Einloggen</button>
      <p>Noch keinen Account? <a href="#" id="show-register-link">Jetzt registrieren</a></p>
    </form>
  `;
  const loginForm = document.querySelector('#login-form');
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = document.querySelector('#login-email').value;
    const password = document.querySelector('#login-password').value;
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      showDashboardPage(userCredential.user);
    } catch (error) {
      alert('Fehler beim Login: ' + error.code);
    }
  });
  const registerLink = document.querySelector('#show-register-link');
  registerLink.addEventListener('click', (event) => {
    event.preventDefault();
    showRegisterPage();
  });
}

// --- SEITE 2: REGISTRIERUNG (unverändert) ---
function showRegisterPage() {
  app.innerHTML = `
    <form id="register-form">
      <h1>Account erstellen</h1>
      <label for="register-firstname">Vorname</label>
      <input type="text" id="register-firstname" required>
      <label for="register-lastname">Nachname</label>
      <input type="text" id="register-lastname" required>
      <label for="register-company">Firma (Optional)</label>
      <input type="text" id="register-company">
      <label for="register-street">Straße & Hausnummer</label>
      <input type="text" id="register-street" required>
      <label for="register-zip">PLZ</label>
      <input type="text" id="register-zip" required>
      <label for="register-city">Ort</label>
      <input type="text" id="register-city" required>
      <label for="register-phone">Telefon</label>
      <input type="tel" id="register-phone">
      <label for="register-mobile">Mobil</label>
      <input type="tel" id="register-mobile">
      <label for="register-email">E-Mail</label>
      <input type="email" id="register-email" required>
      <label for="register-password">Passwort (mind. 6 Zeichen)</label>
      <input type="password" id="register-password" required>
      <div>
        <input type="checkbox" id="register-agb" required>
        <label for="register-agb">Ich akzeptiere die AGB.</label>
      </div>
      <button type="submit">Kostenlos registrieren</button>
      <p>Bereits einen Account? <a href="#" id="show-login-link">Zum Login</a></p>
    </form>
  `;
  const registerForm = document.querySelector('#register-form');
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!document.querySelector('#register-agb').checked) {
      alert('Bitte akzeptieren Sie die AGB.');
      return;
    }
    const email = document.querySelector('#register-email').value;
    const password = document.querySelector('#register-password').value;
    const userData = {
      firstName: document.querySelector('#register-firstname').value,
      lastName: document.querySelector('#register-lastname').value,
      company: document.querySelector('#register-company').value,
      street: document.querySelector('#register-street').value,
      zip: document.querySelector('#register-zip').value,
      city: document.querySelector('#register-city').value,
      phone: document.querySelector('#register-phone').value,
      mobile: document.querySelector('#register-mobile').value,
      email: email,
    };
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      await setDoc(doc(db, "users", user.uid), userData);
      showDashboardPage(user);
    } catch (error) {
      alert('Fehler bei der Registrierung: ' + error.code);
    }
  });
  const loginLink = document.querySelector('#show-login-link');
  loginLink.addEventListener('click', (event) => {
    event.preventDefault();
    showLoginPage();
  });
}

// --- SEITE 3: DASHBOARD (unverändert) ---
function showDashboardPage(user) {
  app.innerHTML = `
    <div>
      <h1>Willkommen, ${user.email}!</h1>
      <p>Das ist dein Dashboard.</p>
      <div id="dashboard-content">
        <h2>Meine Kunden</h2>
        <button id="add-customer-button">Neuen Kunden anlegen</button>
        <ul id="customer-list"></ul>
      </div>
      <button id="logout-button">Ausloggen</button>
    </div>
  `;
  const customerList = document.querySelector('#customer-list');
  const q = query(collection(db, "users", user.uid, "kunden"));
  const unsubscribe = onSnapshot(q, (querySnapshot) => {
    customerList.innerHTML = '';
    if (querySnapshot.empty) {
      customerList.innerHTML = '<li>Noch keine Kunden angelegt.</li>';
    } else {
      querySnapshot.forEach((doc) => {
        const customer = doc.data();
        const listItem = document.createElement('li');
        listItem.textContent = `${customer.firstName} ${customer.lastName} (${customer.city})`;
        customerList.appendChild(listItem);
      });
    }
  });
  const logoutButton = document.querySelector('#logout-button');
  logoutButton.addEventListener('click', async () => {
    unsubscribe();
    try {
      await signOut(auth);
      showLoginPage();
    } catch (error) {
      console.error('Fehler beim Logout:', error);
    }
  });
  const addCustomerButton = document.querySelector('#add-customer-button');
  addCustomerButton.addEventListener('click', () => {
    unsubscribe();
    showAddCustomerPage(user);
  });
}

// --- SEITE 4: NEUEN KUNDEN ANLEGEN (die aktualisierte Version) ---
function showAddCustomerPage(user) {
  app.innerHTML = `
    <form id="add-customer-form">
      <h1>Neuen Kunden anlegen</h1>
      <label for="customer-firstname">Vorname</label>
      <input type="text" id="customer-firstname" required>
      <label for="customer-lastname">Nachname</label>
      <input type="text" id="customer-lastname" required>
      <label for="customer-email">E-Mail</label>
      <input type="email" id="customer-email" required>
      <label for="customer-phone">Telefon</label>
      <input type="tel" id="customer-phone">
      <label for="customer-street">Straße</label>
      <input type="text" id="customer-street">
      <label for="customer-housenr">Hausnr.</label>
      <input type="text" id="customer-housenr">
      <label for="customer-zip">PLZ</label>
      <input type="text" id="customer-zip">
      <label for="customer-city">Ort</label>
      <input type="text" id="customer-city">
      <label for="customer-state">Bundesland</label>
      <input type="text" id="customer-state">
      <label for="customer-country">Land</label>
      <input type="text" id="customer-country">
      <label for="customer-horsecount">Anzahl Pferde</label>
      <input type="number" id="customer-horsecount">
      <label for="customer-housing">Haltungsbedingungen</label>
      <textarea id="customer-housing"></textarea>
      <br>
      <button type="submit">Kunden speichern</button>
      <a href="#" id="back-to-dashboard">Zurück zum Dashboard</a>
    </form>
  `;

  const addCustomerForm = document.querySelector('#add-customer-form');
  addCustomerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const customerData = {
      firstName: document.querySelector('#customer-firstname').value,
      lastName: document.querySelector('#customer-lastname').value,
      email: document.querySelector('#customer-email').value,
      phone: document.querySelector('#customer-phone').value,
      street: document.querySelector('#customer-street').value,
      houseNr: document.querySelector('#customer-housenr').value,
      zip: document.querySelector('#customer-zip').value,
      city: document.querySelector('#customer-city').value,
      state: document.querySelector('#customer-state').value,
      country: document.querySelector('#customer-country').value,
      horseCount: document.querySelector('#customer-horsecount').value,
      housingConditions: document.querySelector('#customer-housing').value,
      createdAt: new Date(),
    };
    try {
      const customerCollection = collection(db, "users", user.uid, "kunden");
      await addDoc(customerCollection, customerData);
      showDashboardPage(user);
    } catch (error) {
      console.error("Fehler beim Speichern des Kunden: ", error);
      alert("Fehler: Kunde konnte nicht gespeichert werden.");
    }
  });

  const backLink = document.querySelector('#back-to-dashboard');
  backLink.addEventListener('click', (event) => {
    event.preventDefault();
    showDashboardPage(user);
});
}

// --- STARTPUNKT DER ANWENDUNG ---
showLoginPage();