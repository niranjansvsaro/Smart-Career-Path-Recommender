/**
 * Firebase Web SDK config — replace YOUR_* with values from
 * Firebase Console → Project settings → Your apps → Web app.
 * If placeholders remain, the app runs in localStorage-only mode.
 */
window.SCPR_FIREBASE_CONFIG = {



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
