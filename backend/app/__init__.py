from flask import Flask
from flask_cors import CORS
from app.config import Config
from app.extensions import db, jwt
from app.routes import main
from app.auth import auth
from app.interview_routes import interview_api
from app.models import (
    User,
    Interview,
    InterviewQuestion,
    InterviewAnswer,
    AnswerEvaluation
)


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, origins=["http://localhost:5173"])

    db.init_app(app)
    jwt.init_app(app)

    app.register_blueprint(main)
    app.register_blueprint(auth)
    app.register_blueprint(interview_api)

    with app.app_context():
        db.create_all()

    return app


