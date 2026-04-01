"""Generate career_data.csv with 100+ rows for training."""
import csv
import random

random.seed(42)

CAREERS = {
    "Data Scientist": (
        ["python", "pandas", "numpy", "statistics", "sql", "visualization", "jupyter"],
        ["data analysis", "research", "patterns", "experiments", "insights"],
    ),
    "ML Engineer": (
        ["python", "tensorflow", "pytorch", "mlops", "docker", "kubernetes", "gpu"],
        ["machine learning", "models", "deployment", "scaling", "pipelines"],
    ),
    "Frontend Developer": (
        ["javascript", "react", "html", "css", "typescript", "webpack", "responsive"],
        ["web", "ui", "user experience", "components", "design systems"],
    ),
    "Backend Developer": (
        ["python", "java", "apis", "databases", "rest", "microservices", "redis"],
        ["server", "scalability", "architecture", "logic", "integration"],
    ),
    "UX Designer": (
        ["figma", "wireframing", "prototyping", "user research", "accessibility"],
        ["design", "empathy", "usability", "journey mapping", "creativity"],
    ),
    "Product Manager": (
        ["roadmaps", "stakeholders", "analytics", "agile", "prioritization"],
        ["strategy", "vision", "market", "users", "delivery"],
    ),
    "Cybersecurity Analyst": (
        ["networking", "siem", "ethical hacking", "linux", "compliance"],
        ["security", "threats", "incident response", "risk", "monitoring"],
    ),
    "Cloud Engineer": (
        ["aws", "azure", "terraform", "ci cd", "containers", "networking"],
        ["cloud", "infrastructure", "automation", "reliability", "cost"],
    ),
    "Business Analyst": (
        ["excel", "sql", "requirements", "documentation", "process mapping"],
        ["business", "stakeholders", "analysis", "optimization", "reporting"],
    ),
    "DevOps Engineer": (
        ["docker", "kubernetes", "jenkins", "git", "linux", "monitoring"],
        ["automation", "pipelines", "reliability", "infrastructure", "deployment"],
    ),
    "Mobile Developer": (
        ["swift", "kotlin", "flutter", "react native", "apis", "mobile ui"],
        ["apps", "ios", "android", "performance", "stores"],
    ),
    "Data Engineer": (
        ["spark", "etl", "airflow", "kafka", "sql", "python", "data warehouses"],
        ["pipelines", "big data", "streaming", "quality", "governance"],
    ),
}

rows = []
for career, (skill_pool, interest_pool) in CAREERS.items():
    for i in range(12):
        n_s = random.randint(3, 6)
        n_i = random.randint(2, 4)
        skills = ", ".join(random.sample(skill_pool, min(n_s, len(skill_pool))))
        interests = ", ".join(random.sample(interest_pool, min(n_i, len(interest_pool))))
        rows.append({"skills": skills, "interests": interests, "career": career})

random.shuffle(rows)

with open("career_data.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["skills", "interests", "career"])
    w.writeheader()
    w.writerows(rows)

print(f"Wrote {len(rows)} rows to career_data.csv")
