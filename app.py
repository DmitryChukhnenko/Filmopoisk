import logging
import os
from datetime import datetime

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request

import openai

load_dotenv()

app = Flask(__name__)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def get_ai_response(user_message: str) -> str:
    """
    Send user's message to Yandex Cloud Foundation Models API.

    The function returns generated text from the model
    """

    current_year = datetime.now().year
    enriched_message = (
        f"{user_message}. "
        f"(Current year is {current_year}, search for fresh recommendations)"
    )
    
    client = openai.OpenAI(
        api_key=os.getenv("API_KEY"),
        base_url="https://ai.api.cloud.yandex.net/v1",
        project=os.getenv("PROJECT_ID")
    )

    response = client.responses.create(
        prompt={
            "id": os.getenv("PROMPT_ID"),
        },
        input=enriched_message,
    )

    return response.output_text


@app.route("/")
def index():
    """Render the main chat page."""
    return render_template("index.html")


@app.route("/api/chat", methods=["POST"])
def chat():
    """Receive user message from frontend and return AI answer as JSON."""
    data = request.get_json(silent=True) or {}
    user_message = str(data.get("message", "")).strip()

    if not user_message:
        return jsonify({"error": "Введите сообщение для кинокритика."}), 400

    try:
        ai_text = get_ai_response(user_message)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 500
    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 502
    except Exception:
        logger.exception("Unexpected chat route error")
        return jsonify({"error": "Внутренняя ошибка сервера."}), 500

    return jsonify({"response": ai_text})


if __name__ == "__main__":
    debug_mode = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    app.run(debug=debug_mode)
