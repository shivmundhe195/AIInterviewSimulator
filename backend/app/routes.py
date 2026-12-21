
from flask import Blueprint, jsonify

main = Blueprint("main", __name__)

@main.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "AI Interview Simulator Backend is Running!",
        "status": "success"
    })

@main.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "project": "AI Interview Simulator"
    })
