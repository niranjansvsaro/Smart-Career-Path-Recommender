"""Smart Career Path Recommender — Flask ML API + static frontend.

Auth and user data live in Firebase (see README). This app exposes /predict and /roadmap only.
"""
import os
import pickle
from urllib.parse import unquote

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(os.path.dirname(BASE_DIR), "frontend")
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")
VECTORIZER_PATH = os.path.join(BASE_DIR, "vectorizer.pkl")

app = Flask(__name__, static_folder=None)
CORS(app, resources={r"/*": {"origins": "*"}})

_model = None
_vectorizer = None


def load_ml():
    global _model, _vectorizer
    if _model is not None:
        return
    if not os.path.isfile(MODEL_PATH) or not os.path.isfile(VECTORIZER_PATH):
        raise RuntimeError("Run: python train_model.py (from backend/)")
    with open(VECTORIZER_PATH, "rb") as f:
        _vectorizer = pickle.load(f)
    with open(MODEL_PATH, "rb") as f:
        _model = pickle.load(f)


CAREER_META = {
    "Data Scientist": {
        "description": "Turn data into decisions with statistics, ML, and storytelling.",
        "salary": "$95k–$150k (US, mid-level est.)",
    },
    "ML Engineer": {
        "description": "Build, deploy, and scale machine learning systems in production.",
        "salary": "$110k–$170k",
    },
    "Frontend Developer": {
        "description": "Craft fast, accessible interfaces users love.",
        "salary": "$80k–$135k",
    },
    "Backend Developer": {
        "description": "Design APIs, data layers, and reliable server-side systems.",
        "salary": "$85k–$140k",
    },
    "UX Designer": {
        "description": "Research users and shape intuitive product experiences.",
        "salary": "$75k–$125k",
    },
    "Product Manager": {
        "description": "Define vision, prioritize work, and align teams on outcomes.",
        "salary": "$100k–$165k",
    },
    "Cybersecurity Analyst": {
        "description": "Protect systems through monitoring, testing, and incident response.",
        "salary": "$80k–$130k",
    },
    "Cloud Engineer": {
        "description": "Automate and operate cloud infrastructure at scale.",
        "salary": "$95k–$155k",
    },
    "Business Analyst": {
        "description": "Bridge business needs with data, process, and requirements.",
        "salary": "$70k–$115k",
    },
    "DevOps Engineer": {
        "description": "Ship reliably with CI/CD, observability, and platform automation.",
        "salary": "$95k–$150k",
    },
    "Mobile Developer": {
        "description": "Build native or cross-platform apps for iOS and Android.",
        "salary": "$85k–$140k",
    },
    "Data Engineer": {
        "description": "Engineer pipelines and warehouses for trustworthy analytics.",
        "salary": "$90k–$145k",
    },
}

DEFAULT_META = {
    "description": "A technology career path aligned with your profile.",
    "salary": "$70k–$120k",
}

REQUIRED_SKILLS = {
    "Data Scientist": ["Python", "SQL", "Statistics", "Visualization", "ML basics"],
    "ML Engineer": ["Python", "Deep learning", "MLOps", "Docker", "Cloud"],
    "Frontend Developer": ["JavaScript", "React/Vue", "HTML/CSS", "TypeScript", "Git"],
    "Backend Developer": ["APIs", "Databases", "Python/Java", "Security", "Scaling"],
    "UX Designer": ["Figma", "User research", "Prototyping", "IA", "Accessibility"],
    "Product Manager": ["Roadmaps", "Analytics", "Stakeholders", "Agile", "Strategy"],
    "Cybersecurity Analyst": ["Networking", "SIEM", "Linux", "Risk", "Compliance"],
    "Cloud Engineer": ["AWS/Azure", "Terraform", "Containers", "CI/CD", "Networking"],
    "Business Analyst": ["SQL", "Excel", "Requirements", "Process mapping", "Docs"],
    "DevOps Engineer": ["Docker", "K8s", "CI/CD", "Linux", "Monitoring"],
    "Mobile Developer": ["Swift/Kotlin/Dart", "Mobile UI", "APIs", "Git", "Stores"],
    "Data Engineer": ["SQL", "Python", "ETL", "Spark/Airflow", "Warehousing"],
}


def normalize_career_name(career_name: str) -> str:
    raw = unquote(career_name or "").strip().replace("-", " ")
    keys = list(CAREER_META.keys())
    lower = raw.lower()
    for k in keys:
        if k.lower() == lower:
            return k
    return raw


def roadmap_for_career(career: str):
    templates = {
        "Data Scientist": [
            ("Foundation", ["Learn Python", "Math & statistics basics", "Git", "Linux / CLI"]),
            ("Core Skills", ["Pandas & NumPy", "SQL", "Data visualization", "Experiment design"]),
            ("ML", ["Scikit-learn", "Regression & classification", "Feature engineering", "Model evaluation"]),
            ("Projects", ["Kaggle-style challenge", "End-to-end analysis", "Portfolio on GitHub", "Blog a case study"]),
            ("Career Ready", ["Polish resume", "Optimize LinkedIn", "Interview prep", "Apply & network"]),
        ],
        "ML Engineer": [
            ("Foundation", ["Python proficiency", "Linear algebra refresh", "Git", "Linux"]),
            ("Core ML", ["PyTorch or TensorFlow", "Training loops", "Metrics & debugging", "Data pipelines"]),
            ("MLOps", ["Docker", "Model serving", "CI for ML", "Monitoring"]),
            ("Projects", ["Deploy a model API", "Batch inference pipeline", "Experiment tracking", "Open-source contribution"]),
            ("Career Ready", ["System design for ML", "Resume & portfolio", "Mock interviews", "Apply"]),
        ],
        "Frontend Developer": [
            ("Foundation", ["HTML, CSS, JS", "Responsive layout", "Git", "Accessibility basics"]),
            ("Core Skills", ["React or Vue", "State management", "TypeScript", "Testing (Jest/Vitest)"]),
            ("Tools", ["Build tools", "Design systems", "Performance", "API integration"]),
            ("Projects", ["Clone a complex UI", "Open-source PR", "Personal site", "Component library demo"]),
            ("Career Ready", ["Portfolio site", "Interview coding", "Behavioral stories", "Apply"]),
        ],
        "Backend Developer": [
            ("Foundation", ["Language deep-dive", "HTTP & REST", "Git", "Databases intro"]),
            ("Core Skills", ["SQL & modeling", "API design", "Auth & security", "Caching"]),
            ("Scale", ["Message queues", "Microservices patterns", "Observability", "Containers"]),
            ("Projects", ["CRUD API with tests", "Auth service", "Background jobs", "System design write-up"]),
            ("Career Ready", ["Resume", "LinkedIn", "Leetcode/system design", "Apply"]),
        ],
        "UX Designer": [
            ("Foundation", ["Design principles", "Figma basics", "User research intro", "Accessibility"]),
            ("Core Skills", ["Wireframing", "Prototyping", "Usability testing", "Information architecture"]),
            ("Tools", ["Design systems", "Handoff workflows", "Analytics basics", "Collaboration"]),
            ("Projects", ["Redesign case study", "User test report", "Portfolio pieces", "Design challenge"]),
            ("Career Ready", ["Portfolio site", "Behavioral prep", "Whiteboard exercises", "Apply"]),
        ],
        "Product Manager": [
            ("Foundation", ["Product lifecycle", "User problems", "Metrics", "Stakeholder comms"]),
            ("Core Skills", ["Roadmapping", "Prioritization frameworks", "Analytics", "Agile delivery"]),
            ("Strategy", ["Market sizing", "Competitive analysis", "Go-to-market", "Experimentation"]),
            ("Projects", ["PRD sample", "Launch retrospective doc", "Metric dashboard story", "Side project PM"]),
            ("Career Ready", ["STAR stories", "Resume", "Mock interviews", "Apply"]),
        ],
        "Cybersecurity Analyst": [
            ("Foundation", ["Networking basics", "Linux", "Security concepts", "Ethics & compliance"]),
            ("Core Skills", ["SIEM basics", "Threat modeling", "Vuln management", "Incident response"]),
            ("Tools", ["Wireshark", "Scripting for security", "Logging", "Cloud security intro"]),
            ("Projects", ["Home lab", "CTF write-ups", "Policy template", "Automation script"]),
            ("Career Ready", ["Certs roadmap", "Resume", "Interview prep", "Apply"]),
        ],
        "Cloud Engineer": [
            ("Foundation", ["Networking", "Linux", "IaC intro", "One cloud provider"]),
            ("Core Skills", ["VPC & compute", "Storage & DB", "IAM", "Cost basics"]),
            ("Automation", ["Terraform", "CI/CD", "Containers", "Observability"]),
            ("Projects", ["Multi-tier deploy", "IaC repo", "Cost report", "Runbook"]),
            ("Career Ready", ["Certifications", "Resume", "Scenario interviews", "Apply"]),
        ],
        "Business Analyst": [
            ("Foundation", ["Excel / sheets", "Process mapping", "Requirements basics", "Stakeholder comms"]),
            ("Core Skills", ["SQL", "Documentation", "User stories", "Data literacy"]),
            ("Analysis", ["Root cause", "KPIs", "Prioritization", "Workshop facilitation"]),
            ("Projects", ["BRD sample", "Process improvement case", "Dashboard mock", "Retro doc"]),
            ("Career Ready", ["Resume", "Case practice", "Interview prep", "Apply"]),
        ],
        "DevOps Engineer": [
            ("Foundation", ["Linux", "Shell", "Git", "Networking"]),
            ("Core Skills", ["Docker", "CI/CD", "Configuration management", "Monitoring"]),
            ("Platform", ["Kubernetes intro", "IaC", "Secrets management", "SRE practices"]),
            ("Projects", ["Pipeline for sample app", "K8s cluster lab", "Monitoring stack", "Incident drill"]),
            ("Career Ready", ["Resume", "System design", "On-call stories", "Apply"]),
        ],
        "Mobile Developer": [
            ("Foundation", ["Language (Swift/Kotlin/Dart)", "Mobile UX", "Git", "App lifecycle"]),
            ("Core Skills", ["UI components", "Navigation", "State", "Local storage"]),
            ("Platform", ["APIs", "Push notifications", "Performance", "Store guidelines"]),
            ("Projects", ["Utility app", "Clone UI", "Open-source PR", "Published beta"]),
            ("Career Ready", ["Portfolio", "Interview apps", "Behavioral prep", "Apply"]),
        ],
        "Data Engineer": [
            ("Foundation", ["SQL", "Python", "Data modeling", "Git"]),
            ("Core Skills", ["ETL patterns", "Batch vs stream", "Data quality", "Orchestration"]),
            ("Stack", ["Spark or cloud ETL", "Warehouses", "Kafka intro", "Airflow"]),
            ("Projects", ["Pipeline project", "dbt or similar", "Monitoring metrics", "Docs"]),
            ("Career Ready", ["Resume", "Data system design", "Interview prep", "Apply"]),
        ],
    }
    key = career if career in templates else "Data Scientist"
    phases = [{"phase": p, "tasks": t} for p, t in templates[key]]
    return {"career": career, "phases": phases}


@app.route("/api/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True) or {}
    skills = (data.get("skills") or "").strip()
    interests = (data.get("interests") or "").strip()
    if not skills and not interests:
        return jsonify({"error": "Provide skills and/or interests"}), 400
    try:
        load_ml()
    except RuntimeError as e:
        return jsonify({"error": str(e)}), 503
    text = f"{skills} {interests}".strip()
    X = _vectorizer.transform([text])
    if not hasattr(_model, "predict_proba"):
        pred = _model.predict(X)[0]
        meta = CAREER_META.get(pred, DEFAULT_META)
        return jsonify(
            {
                "predictions": [
                    {
                        "career": pred,
                        "confidence": 100.0,
                        "description": meta["description"],
                        "salary": meta["salary"],
                        "required_skills": REQUIRED_SKILLS.get(
                            pred,
                            ["Communication", "Problem solving", "Git", "Documentation"],
                        ),
                    }
                ]
            }
        )
    proba = _model.predict_proba(X)[0]
    classes = _model.classes_
    top_idx = proba.argsort()[::-1][:3]
    out = []
    for i in top_idx:
        c = classes[i]
        pct = round(float(proba[i]) * 100, 1)
        meta = CAREER_META.get(c, DEFAULT_META)
        out.append(
            {
                "career": c,
                "confidence": pct,
                "description": meta["description"],
                "salary": meta["salary"],
                "required_skills": REQUIRED_SKILLS.get(
                    c, ["Communication", "Problem solving", "Git", "Documentation"]
                ),
            }
        )
    return jsonify({"predictions": out})


@app.route("/api/roadmap/<path:career_name>", methods=["GET"])
def roadmap(career_name):
    if not career_name:
        return jsonify({"error": "Career required"}), 400
    career = normalize_career_name(career_name)
    data = roadmap_for_career(career)
    return jsonify(data)


# Aliases (no /api prefix)
@app.route("/predict", methods=["POST"])
def predict_alias():
    return predict()


@app.route("/roadmap/<path:career_name>", methods=["GET"])
def roadmap_alias(career_name):
    return roadmap(career_name)


def _serve_frontend(path):
    if path == "" or path == "/":
        path = "index.html"
    target = os.path.join(FRONTEND_DIR, path)
    if os.path.isfile(target):
        return send_from_directory(FRONTEND_DIR, path)
    return jsonify({"error": "Not found"}), 404


@app.route("/")
def frontend_root():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/<path:path>")
def frontend(path):
    if path.startswith("api/"):
        return jsonify({"error": "Not found"}), 404
    ext = os.path.splitext(path)[1]
    if ext in (".html", ".css", ".js", ".ico", ".png", ".svg", ".jpg", ".webp"):
        return _serve_frontend(path)
    if path == "" or not ext:
        return send_from_directory(FRONTEND_DIR, "index.html")
    return _serve_frontend(path)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
