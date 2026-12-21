"""Start the JALFRIS Flask website: python run.py"""
from backend.main import app
from backend.config import PORT, env

if __name__ == "__main__":
    app.run(host=env("HOST", "0.0.0.0"), port=PORT, debug=env("RELOAD") == "1")
