# Smart Career Path Recommender

A full-stack career guidance app: **vanilla HTML/CSS/JS** frontend, **Flask** API for ML predictions and roadmaps, **Firebase Authentication** for signup/login/logout, and **Cloud Firestore** for user data (profile, quiz, recommendations, progress).

## Features

- Animated landing page, glassmorphism UI, dark/light mode
- **Firebase Auth**: email/password sign-up, sign-in, sign-out (no Flask auth)
- **Cloud Firestore**: profile, quiz answers, career results, roadmap progress
- Skill assessment quiz → **scikit-learn** `LogisticRegression` + `CountVectorizer` (`POST /predict`)
- Career roadmaps (`GET /roadmap/<career>`)
- Dashboard, recommendations, timeline roadmap, progress tracking
- Optional: chatbot widget, resume keyword checker

## Architecture

| Layer | Responsibility |
|--------|----------------|
| **Firebase Auth** | Identity only |
| **Cloud Firestore** | `users/{uid}` — profile, `quiz`, `careerResult`, `progress` |
| **Flask** | Load `model.pkl` / `vectorizer.pkl`, return predictions + static roadmap JSON |
| **Browser** | UI, calls Firebase SDK + Flask `fetch` |

Firestore document shape (`users/{uid}`):

```text
{
  displayName: string,
  email: string,
  quiz: { interests, ratings, payload, savedAt, ... },
  careerResult: {
    predictions: [ { career, confidence, description, salary, required_skills } ],
    selectedCareer: string
  },
  progress: {
    career: string,
    completedTasks: string[],
    stats: { skills, courses, projects }
  },
  updatedAt: Timestamp
}
```

## Prerequisites

- Python 3.10+
- A **Firebase** project (Blaze not required for Auth + reasonable Firestore usage on free tier for development)
- Node not required (no bundler)

## Firebase setup

1. Go to [Firebase Console](https://console.firebase.google.com/), create a project.
2. **Authentication** → Sign-in method → enable **Email/Password**.
3. **Firestore Database** → Create database → start in **test mode** for local dev (lock down with rules before production).
4. **Project settings** → Your apps → **Web** (`</>`) → register app → copy the `firebaseConfig` object.
5. Paste values into `frontend/firebase-config.js` (replace the `YOUR_*` placeholders).

### Example Firestore security rules (production-oriented)

Adjust UIDs and fields as needed; this pattern restricts reads/writes to the signed-in user’s own document:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

For early development you may use test rules; **do not** ship those to production.

## Backend (Flask + ML)

```bash
cd backend
pip install -r requirements.txt
python train_model.py    # generates model.pkl and vectorizer.pkl
python app.py            # http://127.0.0.1:5000
```

**Endpoints** (CORS enabled):

- `POST /predict` — body: `{ "skills": "...", "interests": "..." }` → top 3 careers + metadata
- `GET /roadmap/<career>` — JSON phases and tasks

Authentication and user persistence are **not** implemented in Flask; use Firebase in the browser.

## Frontend

1. Configure `frontend/firebase-config.js`.
2. Open the app in one of these ways:
   - **Recommended**: run Flask (`python app.py`) and browse `http://127.0.0.1:5000` so API calls are same-origin.
   - Or serve `frontend/` with any static server and set Flask URL in `script.js` (`API_BASE`) if cross-origin (ensure Flask-CORS allows your origin).

Pages: `index.html`, `login.html`, `dashboard.html`, `quiz.html`, `recommendation.html`, `roadmap.html`, `progress.html`.

## Behavior without Firebase keys

If `firebase-config.js` still contains placeholder `YOUR_*` values, the app skips Firebase initialization and falls back to **localStorage-only** auth and data (for quick UI demos). For real sign-in and cloud sync, add valid Firebase config.

## Deployment notes

- **Frontend**: Netlify / Vercel / Firebase Hosting — add your production Flask API URL if the ML API is not on the same host (update `API_BASE` in `script.js` or use env injection at build time).
- **Backend**: Render / Railway / Fly.io — run `gunicorn` or similar, ship `model.pkl`, `vectorizer.pkl`, and `career_data.csv` (retrain in CI if desired).
- Restrict Firebase API keys in the [Google Cloud Console](https://console.cloud.google.com/) (HTTP referrers) for web apps.

## Project structure

```text
frontend/
  index.html
  login.html
  dashboard.html
  quiz.html
  recommendation.html
  roadmap.html
  progress.html
  style.css
  script.js
  firebase-config.js    # your Firebase web config
backend/
  app.py
  train_model.py
  career_data.csv
  model.pkl
  vectorizer.pkl
  requirements.txt
```

## License

Use and modify freely for learning and portfolio projects.
