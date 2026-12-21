from app.extensions import db
from datetime import datetime


class AnswerEvaluation(db.Model):
    __tablename__ = "answer_evaluations"

    id = db.Column(db.Integer, primary_key=True)

    answer_id = db.Column(
        db.Integer,
        db.ForeignKey("interview_answers.id"),
        nullable=False
    )

    correctness = db.Column(db.Float, nullable=False)
    relevance = db.Column(db.Float, nullable=False)
    completeness = db.Column(db.Float, nullable=False)
    clarity = db.Column(db.Float, nullable=False)
    explanation_quality = db.Column(db.Float, nullable=False)

    total_score = db.Column(db.Float, nullable=False)

    feedback = db.Column(db.Text)
    strengths = db.Column(db.Text)
    weaknesses = db.Column(db.Text)
    improved_answer = db.Column(db.Text)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
