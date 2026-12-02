import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))
os.environ.setdefault("KERAS_HOME", str(ROOT_DIR / ".keras_cache"))
os.environ.setdefault("MPLCONFIGDIR", str(ROOT_DIR / ".mpl_cache"))

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
import mysql.connector
from backend.config import Config
from backend.database.connection import check_db_health
from backend.routes.admin_routes import admin_bp
from backend.routes.auth_routes import auth_bp
from backend.routes.flower_routes import flower_bp
from backend.routes.model_routes import model_bp
from backend.routes.prediction_routes import prediction_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = Config.MAX_CONTENT_LENGTH

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        supports_credentials=True,
    )

    Config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    Config.GRADCAM_DIR.mkdir(parents=True, exist_ok=True)
    Config.SPECIES_THUMB_DIR.mkdir(parents=True, exist_ok=True)
    Config.REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    app.register_blueprint(auth_bp)
    app.register_blueprint(prediction_bp)
    app.register_blueprint(flower_bp)
    app.register_blueprint(model_bp)
    app.register_blueprint(admin_bp)

    @app.route("/api/health", methods=["GET"])
    def health():
        db_ok, db_err = check_db_health()
        status_code = 200 if db_ok else 503
        return (
            jsonify(
                {
                    "status": "healthy" if db_ok else "degraded",
                    "database": "connected" if db_ok else f"error: {db_err}",
                }
            ),
            status_code,
        )

    @app.route("/uploads/<path:filename>", methods=["GET"])
    def serve_uploads(filename: str):
        return send_from_directory(Config.UPLOAD_DIR, filename)

    @app.route("/reports/<path:filename>", methods=["GET"])
    def serve_reports(filename: str):
        return send_from_directory(Config.REPORTS_DIR, filename)

    frontend_dist = ROOT_DIR / "frontend" / "dist"

    @app.route("/", defaults={"path": ""}, methods=["GET"])
    @app.route("/<path:path>", methods=["GET"])
    def serve_frontend(path: str):
        if path.startswith(("api/", "uploads/", "reports/")):
            return jsonify({"error": "Endpoint not found."}), 404
        if frontend_dist.exists():
            candidate = frontend_dist / path
            if path and candidate.exists() and candidate.is_file():
                return send_from_directory(frontend_dist, path)
            index_file = frontend_dist / "index.html"
            if index_file.exists():
                return send_from_directory(frontend_dist, "index.html")
        return jsonify({"service": "FloraVision AI Flask API", "status": "running"}), 200

    @app.errorhandler(mysql.connector.Error)
    def handle_mysql_error(err):
        return (
            jsonify(
                {
                    "error": f"MySQL database unavailable ({err}). Configure backend/.env and run backend/database/init_db.py."
                }
            ),
            503,
        )

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({"error": "Uploaded file exceeds 10 MB limit."}), 413

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(500)
    def internal_error(err):
        return jsonify({"error": f"Internal server error: {err}"}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=Config.FLASK_PORT, debug=Config.FLASK_ENV == "development")
