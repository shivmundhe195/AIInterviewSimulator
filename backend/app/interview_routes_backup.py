from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.extensions import db
from app.models import Interview, InterviewQuestion, InterviewAnswer, AnswerEvaluation

from app.services.ai_service import generate_questions
from app.services.evaluation_service import evaluate_answer

interview_api = Blueprint(
    "interview_api",
    __name__,
    url_prefix="/api/interview"
)


@interview_api.route("/generate", methods=["POST"])
@jwt_required()
def generate():

    data = request.get_json() or {}

    job_role = data.get("job_role", "Python Developer")
    category = data.get("category", "Programming")
    difficulty = data.get("difficulty", "Easy")
    count = data.get("count", 5)

    if difficulty not in ["Easy", "Medium", "Hard"]:
        return jsonify({"error": "Invalid difficulty"}), 400

    if not isinstance(count, int) or isinstance(count, bool) or not 1 <= count <= 20:
        return jsonify({"error": "Invalid question count"}), 400

    try:
        user_id = int(get_jwt_identity())

        previous_rows = (
            db.session.query(InterviewQuestion.question_text)
            .join(Interview, InterviewQuestion.interview_id == Interview.id)
            .filter(
                Interview.user_id == user_id,
                Interview.job_role == job_role,
                Interview.category == category
            )
            .all()
        )

        previous_questions = [row[0] for row in previous_rows]

        result = generate_questions(
            job_role,
            category,
            difficulty,
            count,
            previous_questions=previous_questions
        )

        interview = Interview(
            user_id=user_id,
            job_role=job_role,
            category=category,
            difficulty=difficulty,
            total_questions=count,
            status="pending"
        )

        db.session.add(interview)
        db.session.flush()

        saved_questions = []

        for item in result["questions"]:

            question = InterviewQuestion(
                interview_id=interview.id,
                question_text=item["question"],
                topic=item.get("topic", category),
                difficulty=item.get("difficulty", difficulty)
            )

            db.session.add(question)
            db.session.flush()

            saved_questions.append({
                "id": question.id,
                "question": question.question_text,
                "topic": question.topic,
                "difficulty": question.difficulty
            })

        db.session.commit()

        return jsonify({
            "interview_id": interview.id,
            "questions": saved_questions
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Question generation failed")
        return jsonify({"error": "AI question generation failed"}), 500


@interview_api.route("/submit", methods=["POST"])
@jwt_required()
def submit():

    data = request.get_json() or {}

    interview_id = data.get("interview_id")
    answers = data.get("answers")

    if not isinstance(interview_id, int) or isinstance(interview_id, bool):
        return jsonify({"error": "Invalid interview ID"}), 400

    if not isinstance(answers, list) or not answers:
        return jsonify({"error": "Answers are required"}), 400

    user_id = int(get_jwt_identity())

    interview = Interview.query.filter_by(
        id=interview_id,
        user_id=user_id
    ).first()

    if not interview:
        return jsonify({"error": "Interview not found"}), 404

    if interview.status == "completed":
        return jsonify({"error": "Interview already submitted"}), 409

    questions = {
        question.id: question
        for question in InterviewQuestion.query.filter_by(
            interview_id=interview.id
        ).all()
    }

    if len(answers) != len(questions):
        return jsonify({"error": "Submit one answer for every question"}), 400

    seen_ids = set()

    for item in answers:

        if not isinstance(item, dict):
            return jsonify({"error": "Invalid answer format"}), 400

        question_id = item.get("question_id")
        answer_text = item.get("answer", "")

        if not isinstance(question_id, int) or isinstance(question_id, bool):
            return jsonify({"error": "Invalid question ID"}), 400

        if question_id in seen_ids or question_id not in questions:
            return jsonify({"error": "Duplicate or invalid question ID"}), 400

        if not isinstance(answer_text, str) or not answer_text.strip():
            return jsonify({"error": "All answers must be non-empty"}), 400

        if len(answer_text) > 10000:
            return jsonify({"error": "Answer is too long"}), 400

        seen_ids.add(question_id)

    if seen_ids != set(questions.keys()):
        return jsonify({"error": "Every interview question must be answered"}), 400

    results = []

    try:

        for item in answers:

            question = questions[item["question_id"]]
            answer_text = item["answer"].strip()

            evaluation = evaluate_answer(
                interview.job_role,
                interview.category,
                question.question_text,
                answer_text,
                question.difficulty
            )

            saved_answer = InterviewAnswer(
                question_id=question.id,
                answer_text=answer_text
            )

            db.session.add(saved_answer)
            db.session.flush()

            saved_evaluation = AnswerEvaluation(
                answer_id=saved_answer.id,
                correctness=evaluation["correctness"],
                relevance=evaluation["relevance"],
                completeness=evaluation["completeness"],
                clarity=evaluation["clarity"],
                explanation_quality=evaluation["explanation_quality"],
                total_score=evaluation["total_score"],
                feedback=evaluation["feedback"],
                strengths=evaluation["strengths"],
                weaknesses=evaluation["weaknesses"],
                improved_answer=evaluation["improved_answer"]
            )

            db.session.add(saved_evaluation)

            results.append({
                "question_id": question.id,
                "question": question.question_text,
                "answer": answer_text,
                **evaluation
            })

        final_score = round(
            sum(item["total_score"] for item in results) / len(results),
            2
        )

        interview.final_score = final_score
        interview.status = "completed"

        db.session.commit()

        return jsonify({
            "message": "Interview evaluated successfully",
            "interview_id": interview.id,
            "final_score": final_score,
            "total_questions": len(results),
            "results": results
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Answer evaluation failed")
        return jsonify({"error": "Answer evaluation failed"}), 500

