import ollama
import json
import re
from difflib import SequenceMatcher

MODEL_NAME = "qwen3:4b"


ROLE_TOPICS = {
    "Software Developer": [
        "Data Structures and Algorithms",
        "Object Oriented Programming",
        "Database Management",
        "Operating Systems",
        "Computer Networks",
        "Software Engineering",
        "Problem Solving",
        "System Design"
    ],
    "Web Developer": [
        "HTML",
        "CSS",
        "JavaScript",
        "REST APIs",
        "Web Security",
        "Responsive Design",
        "Browser Concepts",
        "Web Performance"
    ],
    "Python Developer": [
        "Python Fundamentals",
        "Python OOP",
        "Decorators",
        "Generators",
        "Exception Handling",
        "Django and Flask",
        "Python Libraries",
        "Database Integration"
    ],
    "Data Analyst": [
        "SQL Queries",
        "Excel",
        "Power BI",
        "Tableau",
        "Data Cleaning",
        "Statistics",
        "Data Visualization",
        "Business Intelligence"
    ],
    "Java Developer": [
        "Core Java",
        "Collections Framework",
        "Multithreading",
        "Exception Handling",
        "JVM",
        "Spring Boot",
        "Hibernate",
        "Database Connectivity"
    ],
    "Frontend Developer": [
        "HTML",
        "CSS",
        "JavaScript",
        "React",
        "DOM Manipulation",
        "State Management",
        "Responsive Design",
        "Frontend Performance"
    ],
    "Backend Developer": [
        "REST APIs",
        "Server Architecture",
        "Database Design",
        "Authentication",
        "Authorization",
        "Caching",
        "Microservices",
        "Backend Security"
    ]
}


def normalize_question(question):
    question = question.lower().strip()
    question = re.sub(r"[^a-z0-9\s]", "", question)
    return " ".join(question.split())


def is_duplicate(question, existing_questions):
    normalized = normalize_question(question)

    for old_question in existing_questions:
        old_normalized = normalize_question(old_question)

        if normalized == old_normalized:
            return True

        similarity = SequenceMatcher(
            None, normalized, old_normalized
        ).ratio()

        if similarity >= 0.80:
            return True

    return False


def generate_questions(job_role, category, difficulty, count,
                       previous_questions=None):

    all_questions = []
    used_questions = list(previous_questions or [])

    role_topics = ROLE_TOPICS.get(
        job_role,
        [
            f"{job_role} fundamentals",
            f"{job_role} practical skills",
            f"{job_role} tools and technologies",
            f"{job_role} problem solving",
            f"{job_role} real-world scenarios"
        ]
    )

    for attempt in range(5):

        remaining = count - len(all_questions)

        if remaining <= 0:
            break

        prompt = f"""
/no_think

You are a professional technical interview question generator.

JOB ROLE: {job_role}
INTERVIEW CATEGORY: {category}
DIFFICULTY: {difficulty}

ROLE-SPECIFIC TOPICS:
{json.dumps(role_topics)}

PREVIOUSLY ASKED QUESTIONS:
{json.dumps(used_questions)}

YOUR TASK:
Generate exactly {remaining} new interview questions.

STRICT REQUIREMENTS:

1. Questions MUST be specifically relevant to the selected job role.
2. Use the role-specific topics provided above.
3. Do not generate generic programming questions for every role.
4. Select different topics for different questions whenever possible.
5. Do not repeat previously asked questions.
6. Do not create paraphrased versions of previous questions.
7. Questions must match the selected interview category.
8. Questions must match the requested difficulty: {difficulty}.
9. Include practical and real-world scenarios where appropriate.
10. Do not include answers or explanations.
11. Every question must be meaningful and professionally written.

ROLE-SPECIFIC GUIDANCE:

- Software Developer: focus on software engineering, DSA,
  OOP, databases and system design.
- Web Developer: focus on HTML, CSS, JavaScript,
  browser concepts and web technologies.
- Python Developer: focus on Python language,
  Python libraries, frameworks and practical coding.
- Data Analyst: focus on SQL, Excel, statistics,
  dashboards and business data analysis.
- Java Developer: focus on Core Java, JVM,
  collections, multithreading and Spring Boot.
- Frontend Developer: focus on React, JavaScript,
  HTML, CSS and frontend architecture.
- Backend Developer: focus on APIs, databases,
  authentication, server architecture and security.

Return valid JSON only in this format:

{{
  "questions": [
    {{
      "question": "Write a role-specific interview question",
      "topic": "Specific topic name",
      "difficulty": "{difficulty}"
    }}
  ]
}}
"""

        response = ollama.chat(
            model=MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            think=False,
            format="json",
            options={
                "temperature": 0.9,
                "num_predict": 1800
            }
        )

        content = response["message"]["content"]

        if not content:
            continue

        try:
            result = json.loads(content)
        except json.JSONDecodeError:
            continue

        for item in result.get("questions", []):

            question = item.get("question", "").strip()

            if not question:
                continue

            if is_duplicate(question, used_questions):
                continue

            all_questions.append({
                "question": question,
                "topic": item.get("topic", category),
                "difficulty": difficulty
            })

            used_questions.append(question)

            if len(all_questions) >= count:
                break

    if len(all_questions) < count:
        raise ValueError(
            f"Could generate only {len(all_questions)} fresh questions "
            f"out of {count}. Try another category or role."
        )

    return {"questions": all_questions[:count]}
