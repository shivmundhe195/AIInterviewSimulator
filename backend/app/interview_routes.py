from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.extensions import db
from app.models import Interview, InterviewQuestion, InterviewAnswer, AnswerEvaluation

from app.services.ai_service import generate_questions
from app.services.evaluation_service import evaluate_answer

from app.services.adaptive_service import (
    calculate_next_difficulty,
    calculate_final_score
)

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

@interview_api.route("/start", methods=["POST"])
@jwt_required()
def start_adaptive_interview():

    data = request.get_json() or {}

    job_role = data.get("job_role", "Python Developer")
    category = data.get("category", "Programming")
    difficulty = data.get("difficulty", "Easy")
    count = data.get("count", 5)

    if difficulty not in ["Easy", "Medium", "Hard"]:
        return jsonify({"error": "Invalid difficulty"}), 400

    if not isinstance(count, int) or isinstance(count, bool) or not 1 <= count <= 20:
        return jsonify({"error": "Invalid question count"}), 400

    if not isinstance(job_role, str) or not job_role.strip() or len(job_role) > 100:
        return jsonify({"error": "Invalid job role"}), 400

    if not isinstance(category, str) or not category.strip() or len(category) > 100:
        return jsonify({"error": "Invalid category"}), 400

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

        generated = generate_questions(
            job_role,
            category,
            difficulty,
            1,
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

        item = generated["questions"][0]

        question = InterviewQuestion(
            interview_id=interview.id,
            question_text=item["question"],
            topic=item.get("topic", category),
            difficulty=difficulty
        )

        db.session.add(question)
        db.session.commit()

        return jsonify({
            "interview_id": interview.id,
            "total_questions": count,
            "current_question": 1,
            "question": {
                "id": question.id,
                "question": question.question_text,
                "topic": question.topic,
                "difficulty": question.difficulty
            }
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Adaptive interview start failed")
        return jsonify({"error": "Could not start interview"}), 500


@interview_api.route("/answer", methods=["POST"])
@jwt_required()
def submit_adaptive_answer():

    data = request.get_json() or {}

    interview_id = data.get("interview_id")
    question_id = data.get("question_id")
    answer_text = data.get("answer")

    if not isinstance(interview_id, int) or isinstance(interview_id, bool):
        return jsonify({"error": "Invalid interview ID"}), 400

    if not isinstance(question_id, int) or isinstance(question_id, bool):
        return jsonify({"error": "Invalid question ID"}), 400

    if not isinstance(answer_text, str) or not answer_text.strip():
        return jsonify({"error": "Answer is required"}), 400

    answer_text = answer_text.strip()

    if len(answer_text) > 10000:
        return jsonify({"error": "Answer is too long"}), 400

    user_id = int(get_jwt_identity())

    interview = Interview.query.filter_by(
        id=interview_id,
        user_id=user_id
    ).first()

    if not interview:
        return jsonify({"error": "Interview not found"}), 404

    if interview.status == "completed":
        return jsonify({"error": "Interview already completed"}), 409

    question = InterviewQuestion.query.filter_by(
        id=question_id,
        interview_id=interview.id
    ).first()

    if not question:
        return jsonify({"error": "Question not found"}), 404

    existing_answer = InterviewAnswer.query.filter_by(
        question_id=question.id
    ).first()

    if existing_answer:
        return jsonify({"error": "This question is already answered"}), 409

    # Only the latest unanswered question can be submitted.
    question_rows = InterviewQuestion.query.filter_by(
        interview_id=interview.id
    ).order_by(InterviewQuestion.id.asc()).all()

    answered_count = (
        db.session.query(InterviewAnswer.id)
        .join(
            InterviewQuestion,
            InterviewAnswer.question_id == InterviewQuestion.id
        )
        .filter(InterviewQuestion.interview_id == interview.id)
        .count()
    )

    if answered_count >= interview.total_questions:
        return jsonify({"error": "Interview question limit reached"}), 409

    if answered_count >= len(question_rows):
        return jsonify({"error": "No pending question"}), 409

    current_question = question_rows[answered_count]

    if current_question.id != question.id:
        return jsonify({"error": "Please answer the current question"}), 409

    try:
        # Evaluate candidate answer.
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

        current_progress = answered_count + 1

        evaluation_result = {
            "question_id": question.id,
            "question": question.question_text,
            "answer": answer_text,
            **evaluation
        }

        # Check whether all questions are completed.
        if current_progress >= interview.total_questions:

            all_results = (
                db.session.query(
                    InterviewQuestion,
                    InterviewAnswer,
                    AnswerEvaluation
                )
                .join(
                    InterviewAnswer,
                    InterviewAnswer.question_id == InterviewQuestion.id
                )
                .join(
                    AnswerEvaluation,
                    AnswerEvaluation.answer_id == InterviewAnswer.id
                )
                .filter(
                    InterviewQuestion.interview_id == interview.id
                )
                .order_by(InterviewQuestion.id.asc())
                .all()
            )

            results = []

            for q, a, e in all_results:
                results.append({
                    "question_id": q.id,
                    "question": q.question_text,
                    "answer": a.answer_text,
                    "correctness": e.correctness,
                    "relevance": e.relevance,
                    "completeness": e.completeness,
                    "clarity": e.clarity,
                    "explanation_quality": e.explanation_quality,
                    "total_score": e.total_score,
                    "feedback": e.feedback,
                    "strengths": e.strengths,
                    "weaknesses": e.weaknesses,
                    "improved_answer": e.improved_answer
                })

            final_score = calculate_final_score(
                [item["total_score"] for item in results]
            )

            interview.final_score = final_score
            interview.status = "completed"

            db.session.commit()

            return jsonify({
                "completed": True,
                "evaluation": evaluation_result,
                "progress": {
                    "current": current_progress,
                    "total": interview.total_questions
                },
                "result": {
                    "interview_id": interview.id,
                    "final_score": final_score,
                    "total_questions": len(results),
                    "results": results
                }
            }), 200

        # Decide difficulty for the next question.
        next_difficulty = calculate_next_difficulty(
            evaluation["total_score"],
            question.difficulty
        )

        # Collect previous questions to prevent repetition.
        previous_rows = (
            db.session.query(InterviewQuestion.question_text)
            .join(Interview, InterviewQuestion.interview_id == Interview.id)
            .filter(
                Interview.id == interview.id
            )
            .all()
        )

        previous_questions = [row[0] for row in previous_rows]

        # Generate exactly one next question.
        generated = generate_questions(
            interview.job_role,
            interview.category,
            next_difficulty,
            1,
            previous_questions=previous_questions
        )

        next_item = generated["questions"][0]

        next_question = InterviewQuestion(
            interview_id=interview.id,
            question_text=next_item["question"],
            topic=next_item.get("topic", interview.category),
            difficulty=next_difficulty
        )

        db.session.add(next_question)
        db.session.commit()

        return jsonify({
            "completed": False,
            "evaluation": evaluation_result,
            "progress": {
                "current": current_progress,
                "total": interview.total_questions
            },
            "next_question": {
                "id": next_question.id,
                "question": next_question.question_text,
                "topic": next_question.topic,
                "difficulty": next_question.difficulty
            }
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Adaptive answer submission failed")
        return jsonify({"error": "Answer evaluation failed"}), 500
# Voice transcription API
from app.services.speech_service import transcribe_audio

@interview_api.route("/transcribe", methods=["POST"])
@jwt_required()
def transcribe_interview_audio():
    import os
    import tempfile

    audio_path = None

    try:
        if "audio" not in request.files:
            return jsonify({"error": "Audio file is required"}), 400

        audio = request.files["audio"]

        if not audio.filename:
            return jsonify({"error": "No audio file selected"}), 400

        allowed_extensions = {
            ".webm", ".wav", ".mp3", ".m4a", ".ogg", ".mp4"
        }

        extension = os.path.splitext(audio.filename)[1].lower()

        if extension not in allowed_extensions:
            return jsonify({"error": "Unsupported audio format"}), 400

        audio_data = audio.read()

        if not audio_data:
            return jsonify({"error": "Audio file is empty"}), 400

        if len(audio_data) > 15 * 1024 * 1024:
            return jsonify({"error": "Audio file exceeds 15 MB limit"}), 413

        with tempfile.NamedTemporaryFile(
            suffix=extension, delete=False
        ) as temp_audio:
            temp_audio.write(audio_data)
            audio_path = temp_audio.name

        result = transcribe_audio(audio_path)

        return jsonify({
            "message": "Audio transcribed successfully",
            "transcript": result["transcript"],
            "language": result["language"],
            "language_probability": result["language_probability"]
        }), 200

    except Exception:
        current_app.logger.exception("Audio transcription failed")
        return jsonify({
            "error": "Unable to transcribe audio. Please try again."
        }), 500

    finally:
        if audio_path and os.path.exists(audio_path):
            os.remove(audio_path)



@interview_api.route("/history", methods=["GET"])
@jwt_required()
def interview_history():
    try:
        user_id = int(get_jwt_identity())

        interviews = (
            Interview.query
            .filter_by(user_id=user_id)
            .order_by(Interview.created_at.desc())
            .limit(50)
            .all()
        )

        history = [{
            "interview_id": item.id,
            "job_role": item.job_role,
            "category": item.category,
            "difficulty": item.difficulty,
            "total_questions": item.total_questions,
            "final_score": item.final_score,
            "status": item.status,
            "created_at": item.created_at.isoformat() if item.created_at else None
        } for item in interviews]

        return jsonify({
            "success": True,
            "total": len(history),
            "history": history
        }), 200

    except Exception:
        current_app.logger.exception("Interview history fetch failed")
        return jsonify({"error": "Unable to fetch interview history"}), 500

@interview_api.route("/history/<int:interview_id>", methods=["GET"])
@jwt_required()
def interview_history_detail(interview_id):
    try:
        user_id = int(get_jwt_identity())

        interview = Interview.query.filter_by(
            id=interview_id,
            user_id=user_id
        ).first()

        if not interview:
            return jsonify({"error": "Interview not found"}), 404

        rows = (
            db.session.query(
                InterviewQuestion,
                InterviewAnswer,
                AnswerEvaluation
            )
            .outerjoin(
                InterviewAnswer,
                InterviewAnswer.question_id == InterviewQuestion.id
            )
            .outerjoin(
                AnswerEvaluation,
                AnswerEvaluation.answer_id == InterviewAnswer.id
            )
            .filter(InterviewQuestion.interview_id == interview.id)
            .order_by(InterviewQuestion.id.asc())
            .all()
        )

        results = []

        for question, answer, evaluation in rows:
            results.append({
                "question_id": question.id,
                "question": question.question_text,
                "difficulty": question.difficulty,
                "answer": answer.answer_text if answer else None,
                "correctness": evaluation.correctness if evaluation else None,
                "relevance": evaluation.relevance if evaluation else None,
                "completeness": evaluation.completeness if evaluation else None,
                "clarity": evaluation.clarity if evaluation else None,
                "explanation_quality": evaluation.explanation_quality if evaluation else None,
                "total_score": evaluation.total_score if evaluation else None,
                "feedback": evaluation.feedback if evaluation else None,
                "strengths": evaluation.strengths if evaluation else None,
                "weaknesses": evaluation.weaknesses if evaluation else None,
                "improved_answer": evaluation.improved_answer if evaluation else None
            })

        return jsonify({
            "success": True,
            "interview": {
                "interview_id": interview.id,
                "job_role": interview.job_role,
                "category": interview.category,
                "difficulty": interview.difficulty,
                "total_questions": interview.total_questions,
                "final_score": interview.final_score,
                "status": interview.status,
                "created_at": interview.created_at.isoformat() if interview.created_at else None
            },
            "results": results
        }), 200

    except Exception:
        current_app.logger.exception("Interview detail fetch failed")
        return jsonify({"error": "Unable to fetch interview details"}), 500

