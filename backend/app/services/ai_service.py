import ollama
import json
import re
from difflib import SequenceMatcher

MODEL_NAME = "qwen3:4b"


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

    for attempt in range(5):

        remaining = count - len(all_questions)

        if remaining <= 0:
            break

        prompt = f"""
/no_think

You are an expert interview question generator.

Generate exactly {remaining} NEW and UNIQUE interview questions.

Job Role: {job_role}
Category: {category}
Difficulty: {difficulty}

Previously asked questions:
{json.dumps(used_questions)}

STRICT RULES:
- Never repeat any previous question.
- Do not create paraphrased versions of previous questions.
- Choose different concepts and topics.
- Keep questions relevant to the job role.
- Questions must match the requested difficulty.
- Return exactly {remaining} questions.

Return valid JSON only:
{{
  "questions": [
    {{
      "question": "A new interview question",
      "topic": "Topic name",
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
                "temperature": 0.7,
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


