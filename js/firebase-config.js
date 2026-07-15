import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyCWtXUmNZBFZe7tSCvzrXic9P-7xAcJZBU",
  authDomain: "studyplanner-cf70c.firebaseapp.com",
  projectId: "studyplanner-cf70c",
  storageBucket: "studyplanner-cf70c.firebasestorage.app",
  messagingSenderId: "406946247898",
  appId: "1:406946247898:web:91ecc14482de07fa2561e3"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
