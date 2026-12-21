from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.services.ai_service import generate_questions

interview_api = Blueprint("interview_api", __name__, url_prefix="/api/interview")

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
        return jsonify({"error": "Question count must be between 1 and 20"}), 400

    try:
        result = generate_questions(job_role, category, difficulty, count)
        return jsonify(result), 200

    except Exception:
        return jsonify({"error": "AI question generation failed"}), 500
