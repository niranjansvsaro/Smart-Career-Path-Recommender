/**
 * Firebase Web SDK config — replace YOUR_* with values from
 * Firebase Console → Project settings → Your apps → Web app.
 * If placeholders remain, the app runs in localStorage-only mode.
 */
window.SCPR_FIREBASE_CONFIG = {


  apiKey: "AIzaSyC24MW-TvM9ZQxLhROnV3OeVk6XwumT0KA",
  authDomain: "smart-career-path-recommender.firebaseapp.com",
  projectId: "smart-career-path-recommender",
  storageBucket: "smart-career-path-recommender.firebasestorage.app",
  messagingSenderId: "225969576046",
  appId: "1:225969576046:web:35d1da715286328f2fae7f",
  measurementId: "G-PFN10RGR8N"
};

(function initScprFirebase() {
  if (typeof firebase === "undefined") {
    window.SCPR_FIREBASE_READY = false;
    return;
  }
  var c = window.SCPR_FIREBASE_CONFIG || {};
  var placeholder =
    !c.apiKey ||
    String(c.apiKey).indexOf("YOUR_") === 0 ||
    String(c.projectId || "").indexOf("YOUR_") === 0;
  if (placeholder) {
    window.SCPR_FIREBASE_READY = false;
    return;
  }
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(c);
    }
    window.SCPR_FIREBASE_READY = true;
  } catch (e) {
    console.warn("Firebase init failed:", e);
    window.SCPR_FIREBASE_READY = false;
  }
})();
