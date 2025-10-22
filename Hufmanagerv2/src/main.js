import './style.css'
import { auth, db } from './firebase-config.js';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";

const app = document.querySelector('#app');

// --- SEITE 1: DIE LOGIN-SEITE ---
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

// --- SEITE 2: DIE REGISTRIERUNGS-SEITE ---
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

  // NEUER DIAGNOSE-CODE HIER EINGEFÜGT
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

    let authUser;

    // --- DIAGNOSE SCHRITT 1: AUTHENTICATION ---
    try {
        console.log("Versuch: Erstelle Nutzer in Authentication...");
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        authUser = userCredential.user;
        console.log("Erfolg: Nutzer in Authentication erstellt. UID:", authUser.uid);
    } catch (error) {
        console.error("!!! FEHLER IN SCHRITT 1 (AUTHENTICATION) !!!", error);
        alert('Fehler bei der Authentifizierung: ' + error.code);
        return;
    }

    // --- DIAGNOSE SCHRITT 2: FIRESTORE ---
    try {
        console.log("Versuch: Schreibe Nutzerdaten in Firestore...");
        await setDoc(doc(db, "users", authUser.uid), userData);
        console.log("Erfolg: Nutzerdaten in Firestore geschrieben.");
    } catch (error) {
        console.error("!!! FEHLER IN SCHRITT 2 (FIRESTORE) !!!", error);
        alert('Fehler beim Datenbank-Schreiben: ' + error.code);
        return;
    }

    console.log("Registrierung komplett erfolgreich!");
    showDashboardPage(authUser);
  });

  const loginLink = document.querySelector('#show-login-link');
  loginLink.addEventListener('click', (event) => {
    event.preventDefault();
    showLoginPage();
  });
}

// --- SEITE 3: DIE DASHBOARD-SEITE ---
function showDashboardPage(user) {
  app.innerHTML = `
    <div>
      <h1>Willkommen, ${user.email}!</h1>
      <p>Das ist dein Dashboard. Hier werden wir Modul 1 bauen.</p>
      <button id="logout-button">Ausloggen</button>
    </div>
  `;
  
  const logoutButton = document.querySelector('#logout-button');
  logoutButton.addEventListener('click', async () => {
    try {
      await signOut(auth);
      showLoginPage();
    } catch (error) {
      console.error('Fehler beim Logout:', error);
    }
  });
}

// --- STARTPUNKT DER ANWENDUNG ---
showLoginPage();