/**
 * Smart Career Path Recommender — shared frontend logic
 */
(function () {
  "use strict";

  const STORAGE = {
    user: "scpr_user",
    dark: "scpr_dark",
    quiz: "scpr_quiz",
    predictions: "scpr_predictions",
    career: "scpr_selected_career",
    roadmap: "scpr_roadmap_tasks",
    stats: "scpr_stats",
  };

  const API_BASE =
    window.location.protocol === "file:"
      ? "http://127.0.0.1:5000"
      : "";

  function apiUrl(path) {
    return `${API_BASE}${path.startsWith("/") ? path : "/" + path}`;
  }

  function isFirebaseReady() {
    return typeof window !== "undefined" && window.SCPR_FIREBASE_READY === true;
  }

  function firestoreDb() {
    return firebase.firestore();
  }

  function authFirebaseErrorMessage(code) {
    const map = {
      "auth/email-already-in-use": "That email is already registered.",
      "auth/invalid-email": "Invalid email address.",
      "auth/weak-password": "Password should be at least 6 characters.",
      "auth/user-not-found": "No account found for this email.",
      "auth/wrong-password": "Incorrect password.",
      "auth/invalid-credential": "Invalid email or password.",
    };
    return map[code] || "Authentication failed. Try again.";
  }

  async function loadUserDocToLocal(uid) {
    if (!isFirebaseReady() || !uid) return;
    try {
      const snap = await firestoreDb().collection("users").doc(uid).get();
      if (!snap.exists) return;
      const d = snap.data() || {};
      if (d.quiz != null) {
        localStorage.setItem(STORAGE.quiz, typeof d.quiz === "string" ? d.quiz : JSON.stringify(d.quiz));
      }
      if (d.careerResult) {
        if (d.careerResult.predictions) {
          localStorage.setItem(
            STORAGE.predictions,
            JSON.stringify(d.careerResult.predictions)
          );
        }
        if (d.careerResult.selectedCareer) {
          localStorage.setItem(STORAGE.career, d.careerResult.selectedCareer);
        }
      }
      if (d.progress) {
        if (Array.isArray(d.progress.completedTasks)) {
          localStorage.setItem(STORAGE.roadmap, JSON.stringify(d.progress.completedTasks));
        }
        if (d.progress.stats) {
          localStorage.setItem(STORAGE.stats, JSON.stringify(d.progress.stats));
        }
      }
    } catch (e) {
      console.warn("Firestore load failed:", e);
    }
  }

  async function firestoreMergeUserDoc(partial) {
    const user = firebase.auth().currentUser;
    if (!user || !isFirebaseReady()) return;
    await firestoreDb()
      .collection("users")
      .doc(user.uid)
      .set(
        {
          ...partial,
          email: user.email,
          displayName: user.displayName || partial.displayName || "",
          updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  }

  /* —— Dark mode —— */
  function initDarkMode() {
    const saved = localStorage.getItem(STORAGE.dark);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const useLight = saved === "light" || (!saved && !prefersDark);
    document.documentElement.classList.toggle("light", useLight);
    document.documentElement.classList.toggle("dark", !useLight);
  }

  function toggleDarkMode() {
    const isLight = document.documentElement.classList.toggle("light");
    document.documentElement.classList.toggle("dark", !isLight);
    localStorage.setItem(STORAGE.dark, isLight ? "light" : "dark");
  }

  function bindDarkToggle() {
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", toggleDarkMode);
    });
  }

  /* —— Page enter animation —— */
  function pageTransition() {
    document.body.classList.add("page-enter");
    requestAnimationFrame(() => {
      document.body.classList.add("page-enter-active");
      document.body.classList.remove("page-enter");
    });
  }

  /* —— Auth —— */
  function getUser() {
    if (isFirebaseReady()) {
      const u = firebase.auth().currentUser;
      if (u) {
        return {
          userId: u.uid,
          uid: u.uid,
          email: u.email || "",
          name: u.displayName || (u.email && u.email.split("@")[0]) || "User",
        };
      }
      return null;
    }
    try {
      return JSON.parse(localStorage.getItem(STORAGE.user) || "null");
    } catch {
      return null;
    }
  }

  function setUser(obj) {
    localStorage.setItem(STORAGE.user, JSON.stringify(obj));
  }

  function clearUser() {
    localStorage.removeItem(STORAGE.user);
  }

  function initAuthPage() {
    const loginForm = document.getElementById("form-login");
    const signupForm = document.getElementById("form-signup");
    const tabs = document.querySelectorAll(".auth-tab");
    const nameGroup = document.getElementById("signup-name-group");

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        const mode = tab.dataset.tab;
        if (mode === "login") {
          loginForm.classList.remove("hidden");
          signupForm.classList.add("hidden");
          if (nameGroup) nameGroup.classList.add("hidden");
        } else {
          loginForm.classList.add("hidden");
          signupForm.classList.remove("hidden");
          if (nameGroup) nameGroup.classList.remove("hidden");
        }
      });
    });

    function showErr(id, msg) {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = msg;
      el.classList.add("visible");
    }

    function clearErrs() {
      document.querySelectorAll(".form-error").forEach((e) => {
        e.classList.remove("visible");
        e.textContent = "";
      });
    }

    if (signupForm) {
      signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearErrs();
        const name = (document.getElementById("signup-name") || {}).value?.trim() || "";
        const email = document.getElementById("signup-email").value.trim();
        const password = document.getElementById("signup-password").value;
        if (!name) return showErr("err-signup-name", "Name is required");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          return showErr("err-signup-email", "Valid email required");
        if (password.length < 6)
          return showErr("err-signup-password", "Min 6 characters");

        if (isFirebaseReady()) {
          try {
            const cred = await firebase
              .auth()
              .createUserWithEmailAndPassword(email, password);
            await cred.user.updateProfile({ displayName: name });
            await firestoreDb().collection("users").doc(cred.user.uid).set(
              {
                displayName: name,
                email: cred.user.email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              },
              { merge: true }
            );
            window.location.href = "dashboard.html";
          } catch (err) {
            showErr(
              "err-signup-email",
              authFirebaseErrorMessage(err.code) || err.message
            );
          }
          return;
        }

        setUser({ name, email, userId: "local-" + Date.now() });
        window.location.href = "dashboard.html";
      });
    }

    if (loginForm) {
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearErrs();
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;
        if (!email) return showErr("err-login-email", "Email required");
        if (!password) return showErr("err-login-password", "Password required");

        if (isFirebaseReady()) {
          try {
            await firebase.auth().signInWithEmailAndPassword(email, password);
            window.location.href = "dashboard.html";
          } catch (err) {
            showErr(
              "err-login-password",
              authFirebaseErrorMessage(err.code) || err.message
            );
          }
          return;
        }

        setUser({
          name: email.split("@")[0],
          email,
          userId: "local-" + email,
        });
        window.location.href = "dashboard.html";
      });
    }
  }

  /* —— Dashboard —— */
  function renderDashboardUI() {
    const u = getUser();
    const welcome = document.getElementById("welcome-user");
    if (welcome && u) welcome.textContent = `Hello, ${u.name} 👋`;

    const careerEl = document.getElementById("dashboard-career");
    const preds = JSON.parse(localStorage.getItem(STORAGE.predictions) || "[]");
    const selected =
      localStorage.getItem(STORAGE.career) ||
      (preds[0] && preds[0].career) ||
      "Complete the quiz for a recommendation";
    if (careerEl) careerEl.textContent = selected;

    const tasks = JSON.parse(localStorage.getItem(STORAGE.roadmap) || "[]");
    const totalEst = 20;
    const pct = Math.min(100, Math.round((tasks.length / totalEst) * 100));
    const ring = document.querySelector(".progress-ring");
    if (ring) ring.style.setProperty("--p", pct);
    const ringLabel = document.querySelector(".progress-ring span");
    if (ringLabel) ringLabel.textContent = pct + "%";

    const skillsCount = document.getElementById("stat-skills");
    const coursesCount = document.getElementById("stat-courses");
    const projectsCount = document.getElementById("stat-projects");
    const stats = JSON.parse(localStorage.getItem(STORAGE.stats) || "{}");
    if (skillsCount) skillsCount.textContent = stats.skills ?? tasks.length;
    if (coursesCount) coursesCount.textContent = stats.courses ?? Math.floor(tasks.length / 2);
    if (projectsCount) projectsCount.textContent = stats.projects ?? Math.floor(tasks.length / 4);

    document.querySelectorAll("[data-logout]").forEach((b) => {
      b.replaceWith(b.cloneNode(true));
    });
    document.querySelectorAll("[data-logout]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.preventDefault();
        if (isFirebaseReady()) {
          firebase
            .auth()
            .signOut()
            .catch(() => {})
            .finally(() => {
              clearUser();
              window.location.href = "login.html";
            });
        } else {
          clearUser();
          window.location.href = "login.html";
        }
      });
    });

    initChatbot();
    initResumeAnalyzer();
  }

  function initDashboard() {
    if (isFirebaseReady()) {
      firebase.auth().onAuthStateChanged(async (user) => {
        if (!user) {
          window.location.href = "login.html";
          return;
        }
        await loadUserDocToLocal(user.uid);
        renderDashboardUI();
      });
      return;
    }
    const u = getUser();
    if (!u) {
      window.location.href = "login.html";
      return;
    }
    renderDashboardUI();
  }

  /* —— Quiz —— */
  const QUIZ_STEPS = 10;

  function initQuiz() {
    const state = {
      step: 1,
      ratings: { python: 3, communication: 3, problemSolving: 3, creativity: 3, math: 3 },
    };

    const fill = document.querySelector(".quiz-progress-bar .fill");
    const steps = document.querySelectorAll(".quiz-step");

    function showStep(n) {
      state.step = n;
      steps.forEach((s) => s.classList.toggle("active", +s.dataset.step === n));
      if (fill) fill.style.width = `${(n / QUIZ_STEPS) * 100}%`;
    }

    function interestPick(stepNum) {
      const step = document.querySelector(`.quiz-step[data-step="${stepNum}"]`);
      const sel = step && step.querySelector(".interest-card.selected");
      return (sel && sel.dataset.interest) || "";
    }

    document.querySelectorAll(".interest-card").forEach((card) => {
      card.addEventListener("click", () => {
        const grid = card.closest(".interest-grid");
        if (!grid) return;
        grid.querySelectorAll(".interest-card").forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
      });
    });

    ["python", "communication", "problemSolving", "creativity", "math"].forEach((key) => {
      const el = document.getElementById("rate-" + key);
      if (el) {
        el.addEventListener("input", () => {
          state.ratings[key] = +el.value;
          const out = document.getElementById("val-" + key);
          if (out) out.textContent = el.value;
        });
      }
    });

    document.querySelectorAll(".goal-option").forEach((opt) => {
      opt.addEventListener("click", () => {
        const parent = opt.parentElement;
        parent.querySelectorAll(".goal-option").forEach((o) => o.classList.remove("selected"));
        opt.classList.add("selected");
      });
    });

    document.getElementById("quiz-next")?.addEventListener("click", () => {
      const s = state.step;
      if (s >= 1 && s <= 3) {
        if (!interestPick(s)) {
          alert("Please select one option for this step.");
          return;
        }
      }
      if (s >= 7 && s <= 10) {
        const g = document.querySelector(`.quiz-step[data-step="${s}"] .goal-option.selected`);
        if (!g) {
          alert("Please select an answer.");
          return;
        }
      }
      if (s < QUIZ_STEPS) showStep(s + 1);
      else {
        const interests = [interestPick(1), interestPick(2), interestPick(3)].filter(Boolean);
        finishQuiz({ interests, ratings: state.ratings });
      }
    });

    document.getElementById("quiz-back")?.addEventListener("click", () => {
      if (state.step > 1) showStep(state.step - 1);
    });

    showStep(1);
  }

  function buildQuizPayload(state) {
    const interestMap = {
      tech: "python javascript apis cloud machine learning",
      design: "figma creativity ui ux prototyping accessibility",
      data: "sql statistics visualization pandas analytics",
      healthcare: "compliance documentation empathy research process",
      business: "stakeholders strategy agile market reporting",
    };
    const interestText = state.interests.map((i) => interestMap[i] || i).join(" ");
    const r = state.ratings;
    const skillParts = [];
    if (r.python >= 4) skillParts.push("python programming");
    if (r.python <= 2) skillParts.push("beginner coding");
    if (r.communication >= 4) skillParts.push("stakeholders presentations");
    if (r.problemSolving >= 4) skillParts.push("algorithms debugging systems");
    if (r.creativity >= 4) skillParts.push("design creativity prototyping");
    if (r.math >= 4) skillParts.push("statistics linear algebra");
    skillParts.push("communication teamwork");
    const skills = skillParts.join(", ");
    const goalBits = [];
    for (let step = 7; step <= 10; step++) {
      const el = document.querySelector(`.quiz-step[data-step="${step}"] .goal-option.selected`);
      if (el && el.dataset.value) goalBits.push(el.dataset.value);
    }
    const goals = (goalBits.join(" ") || "career growth learning").toLowerCase();
    return { skills, interests: `${interestText} ${goals}`.trim() };
  }

  function clientCareerMatch(state) {
    const scores = {};
    const add = (c, v) => {
      scores[c] = (scores[c] || 0) + v;
    };
    const r = state.ratings;
    (state.interests || []).forEach((i) => {
      if (i === "data") {
        add("Data Scientist", 3);
        add("Data Engineer", 2);
        add("Business Analyst", 1);
      }
      if (i === "tech") {
        add("Frontend Developer", 2);
        add("Backend Developer", 2);
        add("DevOps Engineer", 1);
        add("ML Engineer", 2);
      }
      if (i === "design") {
        add("UX Designer", 4);
        add("Frontend Developer", 2);
      }
      if (i === "business") {
        add("Product Manager", 3);
        add("Business Analyst", 3);
      }
      if (i === "healthcare") {
        add("Business Analyst", 2);
        add("Cybersecurity Analyst", 1);
      }
    });
    if (r.python >= 4) {
      add("Backend Developer", 2);
      add("Data Scientist", 2);
      add("ML Engineer", 2);
    }
    if (r.creativity >= 4) add("UX Designer", 2);
    if (r.math >= 4) {
      add("Data Scientist", 2);
      add("ML Engineer", 1);
    }
    if (r.problemSolving >= 4) {
      add("Backend Developer", 1);
      add("Cybersecurity Analyst", 1);
    }
    const careers = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const top = careers.length ? careers : [["Data Scientist", 5]];
    const CAREER_SKILLS = {
      "Data Scientist": ["Python", "SQL", "Statistics", "ML", "Visualization"],
      "UX Designer": ["Figma", "Research", "Prototyping", "IA", "Accessibility"],
      "Product Manager": ["Roadmaps", "Analytics", "Agile", "Strategy", "Users"],
      "Frontend Developer": ["JavaScript", "React", "CSS", "TypeScript", "Git"],
      "Backend Developer": ["APIs", "Databases", "Python", "Security", "Scale"],
      "ML Engineer": ["Python", "PyTorch", "MLOps", "Docker", "Cloud"],
      "Data Engineer": ["SQL", "ETL", "Spark", "Python", "Pipelines"],
      "Business Analyst": ["SQL", "Excel", "Requirements", "Process", "Docs"],
      "DevOps Engineer": ["Docker", "K8s", "CI/CD", "Linux", "Monitoring"],
      "Cybersecurity Analyst": ["Networking", "SIEM", "Linux", "Risk", "IR"],
    };
    const desc = {
      "Data Scientist": "Analyze data, build models, and communicate insights.",
      "UX Designer": "Shape user-centered products through research and design.",
      "Product Manager": "Drive product outcomes with vision and prioritization.",
    };
    return top.slice(0, 3).map(([career], idx) => ({
      career,
      confidence: Math.max(55, 92 - idx * 12),
      description: desc[career] || `${career} — strong fit based on your quiz.`,
      salary: "$75k–$140k (est.)",
      required_skills: CAREER_SKILLS[career] || ["Git", "Communication", "Problem solving"],
    }));
  }

  async function finishQuiz(state) {
    const payload = buildQuizPayload(state);
    localStorage.setItem(
      STORAGE.quiz,
      JSON.stringify({ ...state, payload, savedAt: Date.now() })
    );
    let predictions = clientCareerMatch(state);
    try {
      const res = await fetch(apiUrl("/predict"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.predictions && data.predictions.length)
          predictions = data.predictions;
      }
    } catch {
      /* use client */
    }
    localStorage.setItem(STORAGE.predictions, JSON.stringify(predictions));
    if (predictions[0]) localStorage.setItem(STORAGE.career, predictions[0].career);

    const quizRaw = localStorage.getItem(STORAGE.quiz);
    let quizParsed = null;
    try {
      quizParsed = quizRaw ? JSON.parse(quizRaw) : null;
    } catch {
      quizParsed = null;
    }
    if (isFirebaseReady() && firebase.auth().currentUser) {
      try {
        await firestoreMergeUserDoc({
          quiz: quizParsed,
          careerResult: {
            predictions,
            selectedCareer: predictions[0] ? predictions[0].career : "",
          },
        });
      } catch (e) {
        console.warn("Firestore sync quiz/career failed:", e);
      }
    }

    window.location.href = "recommendation.html";
  }

  /* —— Recommendation page —— */
  function initRecommendation() {
    const grid = document.getElementById("rec-grid");
    const preds = JSON.parse(localStorage.getItem(STORAGE.predictions) || "[]");
    if (!grid) return;
    if (!preds.length) {
      grid.innerHTML =
        '<p class="section">No recommendations yet. <a href="quiz.html">Take the quiz</a>.</p>';
      return;
    }
    grid.innerHTML = "";
    preds.forEach((p) => {
      const card = document.createElement("div");
      card.className = "glass rec-card";
      const tags = (p.required_skills || []).map((t) => `<span class="skill-tag">${t}</span>`).join("");
      const conf = Math.round(p.confidence || 70);
      card.innerHTML = `
        <h3>${escapeHtml(p.career)}</h3>
        <p style="color:var(--text-muted);font-size:0.95rem;">${escapeHtml(p.description || "")}</p>
        <div class="skill-tags">${tags}</div>
        <p><strong>Salary:</strong> ${escapeHtml(p.salary || "N/A")}</p>
        <div class="match-bar"><div class="fill" style="width:${conf}%"></div></div>
        <p style="font-size:0.85rem;color:var(--neon);">${conf}% match</p>
        <button type="button" class="btn btn-primary btn-view-roadmap" data-career="${escapeHtml(p.career)}">View Roadmap</button>
      `;
      grid.appendChild(card);
    });
    grid.querySelectorAll(".btn-view-roadmap").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const c = btn.getAttribute("data-career");
        localStorage.setItem(STORAGE.career, c);
        const preds = JSON.parse(localStorage.getItem(STORAGE.predictions) || "[]");
        if (isFirebaseReady() && firebase.auth().currentUser) {
          try {
            await firestoreMergeUserDoc({
              careerResult: { predictions: preds, selectedCareer: c },
            });
          } catch (e) {
            console.warn("Firestore sync career selection failed:", e);
          }
        }
        window.location.href =
          "roadmap.html?career=" + encodeURIComponent(c);
      });
    });
  }

  function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }

  /* —— Roadmap —— */
  async function initRoadmap() {
    if (isFirebaseReady()) {
      const u = firebase.auth().currentUser;
      if (u) await loadUserDocToLocal(u.uid);
    }
    const params = new URLSearchParams(window.location.search);
    let career =
      params.get("career") ||
      localStorage.getItem(STORAGE.career) ||
      "Data Scientist";

    const container = document.getElementById("roadmap-timeline");
    const titleEl = document.getElementById("roadmap-title");
    if (titleEl) titleEl.textContent = `Roadmap: ${career}`;

    let phases = null;
    try {
      const res = await fetch(
        apiUrl("/roadmap/" + encodeURIComponent(career))
      );
      if (res.ok) {
        const data = await res.json();
        phases = data.phases;
        career = data.career || career;
        if (titleEl) titleEl.textContent = `Roadmap: ${career}`;
      }
    } catch {
      /* fallback */
    }

    if (!phases) {
      phases = defaultRoadmapPhases(career);
    }

    const saved = JSON.parse(localStorage.getItem(STORAGE.roadmap) || "[]");
    const savedSet = new Set(saved);

    if (!container) return;
    container.innerHTML = "";
    const icons = ["fa-layer-group", "fa-code", "fa-wrench", "fa-rocket", "fa-briefcase"];

    phases.forEach((phase, pi) => {
      const wrap = document.createElement("div");
      wrap.className = "timeline-phase";
      const tasks = phase.tasks || [];
      const ul = document.createElement("ul");
      ul.className = "task-list";
      tasks.forEach((task, ti) => {
        const id = `${pi}-${ti}-${task.slice(0, 12)}`;
        const li = document.createElement("li");
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.id = id;
        cb.dataset.taskId = id;
        if (savedSet.has(id)) cb.checked = true;
        cb.addEventListener("change", () => saveRoadmapProgress());
        li.appendChild(cb);
        const lab = document.createElement("label");
        lab.htmlFor = id;
        lab.textContent = task;
        li.appendChild(lab);
        ul.appendChild(li);
      });
      wrap.innerHTML = `
        <div class="timeline-icon"><i class="fas ${icons[pi % icons.length]}"></i></div>
        <div class="glass phase-card">
          <h3>${escapeHtml(phase.phase)}</h3>
        </div>
      `;
      wrap.querySelector(".phase-card").appendChild(ul);
      container.appendChild(wrap);
    });

    async function saveRoadmapProgress() {
      const checked = [];
      container.querySelectorAll('input[type="checkbox"]:checked').forEach((cb) => {
        checked.push(cb.dataset.taskId);
      });
      localStorage.setItem(STORAGE.roadmap, JSON.stringify(checked));
      localStorage.setItem(
        STORAGE.stats,
        JSON.stringify({
          skills: checked.length,
          courses: Math.floor(checked.length / 2),
          projects: Math.floor(checked.length / 4),
        })
      );
      if (isFirebaseReady() && firebase.auth().currentUser) {
        try {
          await firestoreMergeUserDoc({
            progress: {
              career,
              completedTasks: checked,
              stats: JSON.parse(localStorage.getItem(STORAGE.stats) || "{}"),
            },
          });
        } catch (e) {
          console.warn("Firestore progress sync failed:", e);
        }
      }
    }
  }

  function defaultRoadmapPhases(career) {
    return [
      { phase: "Foundation", tasks: ["Learn core tools", "Math & logic basics", "Git", "CLI comfort"] },
      { phase: "Core Skills", tasks: ["Domain fundamentals", "Practice daily", "Join community", "Take a course"] },
      { phase: "Tools", tasks: ["Industry stack", "Automation", "Testing", "Docs"] },
      { phase: "Projects", tasks: ["Portfolio project 1", "Portfolio project 2", "Open source PR", "Case study write-up"] },
      { phase: "Career Ready", tasks: ["Resume", "LinkedIn", "Interview prep", "Apply"] },
    ];
  }

  /* —— Progress page —— */
  function renderProgressUI() {
    const career =
      localStorage.getItem(STORAGE.career) || "Your career path";
    const label = document.getElementById("progress-career-label");
    if (label) label.textContent = career;

    const tasks = JSON.parse(localStorage.getItem(STORAGE.roadmap) || "[]");
    const bar = document.querySelector(".global-progress-bar .fill");
    const pctEl = document.getElementById("progress-pct");
    const total = 20;
    const pct = Math.min(100, Math.round((tasks.length / total) * 100));
    if (bar) bar.style.width = pct + "%";
    if (pctEl) pctEl.textContent = pct + "%";

    const list = document.getElementById("progress-checklist");
    if (list) {
      list.innerHTML = "";
      tasks.forEach((tid) => {
        const li = document.createElement("li");
        li.textContent = "Task completed ✓ (" + tid + ")";
        list.appendChild(li);
      });
      if (!tasks.length)
        list.innerHTML = "<li>Complete items on the <a href='roadmap.html'>roadmap</a>.</li>";
    }
  }

  async function initProgressPage() {
    if (isFirebaseReady()) {
      firebase.auth().onAuthStateChanged(async (user) => {
        if (!user) {
          window.location.href = "login.html";
          return;
        }
        await loadUserDocToLocal(user.uid);
        renderProgressUI();
      });
      return;
    }
    renderProgressUI();
  }

  /* —— Chatbot —— */
  function initChatbot() {
    const fab = document.querySelector("[data-chatbot-toggle]");
    const panel = document.getElementById("chatbot-panel");
    const input = document.getElementById("chatbot-input");
    const body = document.getElementById("chatbot-body");
    if (!fab || !panel) return;

    fab.addEventListener("click", () => panel.classList.toggle("open"));

    function reply(text) {
      const lower = text.toLowerCase();
      if (/roadmap|path|learn/i.test(lower))
        return "Open Roadmap from the sidebar and check off tasks as you go — progress syncs when you're logged in.";
      if (/quiz|assessment/i.test(lower))
        return "Take the Skill Assessment quiz — we use your answers (and ML on the server) to suggest careers.";
      if (/salary|pay/i.test(lower))
        return "Salary ranges on cards are static estimates for the US market; always verify for your region.";
      if (/hello|hi\b/i.test(lower)) return "Hey! I'm your career assistant. Ask about roadmaps, the quiz, or salaries.";
      return "Try asking about the quiz, roadmap, or how recommendations work. I keep answers short!";
    }

    document.getElementById("chatbot-send")?.addEventListener("click", () => {
      const t = (input && input.value.trim()) || "";
      if (!t || !body) return;
      body.innerHTML += `<p><strong>You:</strong> ${escapeHtml(t)}</p>`;
      body.innerHTML += `<p><strong>Assistant:</strong> ${escapeHtml(reply(t))}</p>`;
      input.value = "";
      body.scrollTop = body.scrollHeight;
    });
  }

  /* —— Resume keyword analyzer —— */
  function initResumeAnalyzer() {
    const btn = document.getElementById("resume-analyze-btn");
    const ta = document.getElementById("resume-text");
    const out = document.getElementById("resume-keywords");
    if (!btn || !ta || !out) return;
    const LEX = [
      "python",
      "javascript",
      "react",
      "sql",
      "aws",
      "docker",
      "kubernetes",
      "machine learning",
      "figma",
      "agile",
      "leadership",
      "analytics",
    ];
    btn.addEventListener("click", () => {
      const text = ta.value.toLowerCase();
      const found = LEX.filter((k) => text.includes(k));
      out.innerHTML =
        found.length > 0
          ? "<strong>Keywords detected:</strong> " + found.join(", ")
          : "Add more technical terms (e.g. Python, SQL, React) to strengthen ATS alignment.";
    });
  }

  /* —— Particles —— */
  function spawnParticles(container, count) {
    if (!container) return;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("div");
      p.className = "particle";
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDelay = -Math.random() * 20 + "s";
      container.appendChild(p);
    }
  }

  /* —— Boot —— */
  document.addEventListener("DOMContentLoaded", () => {
    initDarkMode();
    bindDarkToggle();
    pageTransition();

    const page = document.body.dataset.page || "";

    if (page === "auth") initAuthPage();
    if (page === "dashboard") initDashboard();
    if (page === "quiz") {
      initQuiz();
      initChatbot();
    }
    if (page === "recommendation") initRecommendation();
    if (page === "roadmap") initRoadmap();
    if (page === "progress") initProgressPage();

    spawnParticles(document.getElementById("particles"), 24);

    document.querySelectorAll(".sidebar a").forEach((a) => {
      if (a.getAttribute("href") === window.location.pathname.split("/").pop())
        a.classList.add("active");
    });
  });
})();
