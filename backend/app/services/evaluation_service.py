import ollama
import json

MODEL_NAME = "qwen3:4b"

SCORE_FIELDS = [
    "correctness",
    "relevance",
    "completeness",
    "clarity",
    "explanation_quality"
]

TEXT_FIELDS = [
    "feedback",
    "strengths",
    "weaknesses",
    "improved_answer"
]


def evaluate_answer(job_role, category, question, answer, difficulty):

    prompt = f"""
/no_think

You are an expert technical interview evaluator.

Evaluate this candidate answer independently.
Do not reuse scores from previous evaluations.

Job Role: {job_role}
Category: {category}
Difficulty: {difficulty}

Question:
{question}

Candidate Answer:
{answer}

Evaluate these five criteria from 0 to 10:

1. correctness: Technical accuracy.
2. relevance: Relevance to the question.
3. completeness: Coverage of important points.
4. clarity: Clear communication.
5. explanation_quality: Quality of reasoning and examples.

Scoring guide:
0-2: Incorrect or almost no meaningful answer.
3-4: Limited understanding.
5-6: Partially correct with important gaps.
7-8: Correct with minor gaps.
9-10: Accurate, complete and well explained.

Important:
- Judge the actual candidate answer, not an ideal answer.
- A very short or irrelevant answer must not receive high scores.
- A correct short answer should receive credit for correctness.
- Scores must agree with written feedback.
- Evaluate every question independently.
- Do not copy example scores or previous scores.
- Do not automatically assign identical scores.

Return valid JSON only.

Required JSON fields:
correctness (number)
relevance (number)
completeness (number)
clarity (number)
explanation_quality (number)
feedback (non-empty string)
strengths (non-empty string)
weaknesses (non-empty string)
improved_answer (non-empty string)

All text fields must describe this actual question and answer.
Never return placeholder text.
"""

    last_error = None

    for attempt in range(3):
        try:
            response = ollama.chat(
                model=MODEL_NAME,
                messages=[{"role": "user", "content": prompt}],
                think=False,
                format="json",
                options={
                    "temperature": 0.3,
                    "num_predict": 700
                }
            )

            result = json.loads(response["message"]["content"])

            for field in SCORE_FIELDS:
                value = result.get(field)

                if isinstance(value, bool) or not isinstance(value, (int, float)):
                    raise ValueError(f"Invalid score: {field}")

                if not 0 <= value <= 10:
                    raise ValueError(f"Score out of range: {field}")

            for field in TEXT_FIELDS:
                value = result.get(field)

                if not isinstance(value, str) or not value.strip():
                    if field == "strengths":
                        if not answer.strip():
                            result[field] = "No answer was provided."
                        elif max(result["correctness"], result["relevance"]) <= 2:
                            result[field] = "No meaningful technical strength was demonstrated in this response."
                        else:
                            result[field] = "The candidate made an attempt to address the question."

                    elif field == "feedback":
                        result[field] = "The answer was evaluated using the five scoring criteria."

                    elif field == "weaknesses":
                        result[field] = "The answer needs more technical detail and accuracy."

                    elif field == "improved_answer":
                        raise ValueError("Improved answer is missing.")

                if result[field].strip().lower() in {
                    "detailed feedback",
                    "candidate strengths",
                    "areas to improve",
                    "example of a better answer"
                }:
                    raise ValueError(f"Placeholder text: {field}")

            result["total_score"] = round(
                sum(result[field] for field in SCORE_FIELDS) / 5, 2
            )

            return result

        except Exception as error:
            last_error = error
            prompt += f"""

Previous response was invalid: {error}
Return all required fields correctly in valid JSON.
"""

    raise ValueError(
        f"AI evaluation failed after 3 attempts. Last error: {last_error}"
    )


