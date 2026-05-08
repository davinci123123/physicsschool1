

from __future__ import annotations

import os
import socket
import sys

import requests
from flask import Flask, abort, jsonify, request, send_from_directory

ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC_HTML = os.path.join(ROOT, "public_html")
PUBLIC_DIR = os.path.join(ROOT, "public")
WEB_ROOT = PUBLIC_HTML if os.path.isdir(PUBLIC_HTML) else (PUBLIC_DIR if os.path.isdir(PUBLIC_DIR) else ROOT)
MAX_CHARS = 20_000

DEFAULT_BASE = "https://api.openai.com/v1"
DEFAULT_MODEL = "gpt-4o-mini"


def _is_local_ollama(url: str) -> bool:
    u = (url or "").lower()
    return "127.0.0.1:11434" in u or "localhost:11434" in u

SYSTEM_PROMPT = """Представь, что ты опытный преподаватель физики (школьная программа Российской федерации (ФГОС), ведешь занятия у 7-11х классов).
Реши задачу по тексту ученика.

Требования:
- Кратко перефразируй условие (по пунктам, если их несколько).
- Укажи используемые законы и формулы в обозначениях из условия.
- Покажи ход вычислений с единицами СИ (или теми, что в задаче).
- В конце чётко выдели ответ(ы).
- Если данных не хватает или условие противоречиво - объясни, чего не хватает.
- Пиши по-русски. Используй Markdown (заголовки ##, списки, **жирный** для ответов).
- Не выдумывай числа, которых нет в условии, без оговорки."""

app = Flask(__name__)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"ok": True})


@app.route("/api/solve", methods=["POST"])
def solve():
    data = request.get_json(force=True, silent=True) or {}
    text = (data.get("text") or "").strip()
    if not text:
        return jsonify({"ok": False, "error": "Вставьте текст задачи."}), 400
    if len(text) > MAX_CHARS:
        return jsonify({"ok": False, "error": f"Слишком длинный текст (максимум {MAX_CHARS} символов)."}), 400

    base_url = (data.get("base_url") or os.environ.get("OPENAI_BASE_URL") or DEFAULT_BASE).rstrip("/")
    model = (data.get("model") or os.environ.get("OPENAI_MODEL") or DEFAULT_MODEL).strip()

    api_key = (data.get("api_key") or "").strip() or (os.environ.get("OPENAI_API_KEY") or "").strip()
    if not api_key and not _is_local_ollama(base_url):
        return (
            jsonify(
                {
                    "ok": False,
                    "error": "Нужен ключ API: задайте OPENAI_API_KEY при запуске сервера или введите ключ в форме. Для локального Ollama укажите Base URL (127.0.0.1:11434/v1) - ключ можно не вводить.",
                }
            ),
            400,
        )

    url = f"{base_url}/chat/completions"
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    if "openrouter.ai" in base_url.lower():
        referer = (os.environ.get("OPENROUTER_HTTP_REFERER") or "http://127.0.0.1:5050").strip()
        headers["HTTP-Referer"] = referer
        headers["X-Title"] = (os.environ.get("OPENROUTER_X_TITLE") or "Physics School").strip()
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": text},
        ],
        "temperature": 0.25,
    }

    try:
        r = requests.post(url, headers=headers, json=payload, timeout=120)
    except requests.RequestException as e:
        return jsonify({"ok": False, "error": f"Ошибка сети: {e}"}), 502

    try:
        body = r.json()
    except ValueError:
        return jsonify({"ok": False, "error": f"Некорректный ответ сервера ({r.status_code})."}), 502

    if r.status_code >= 400:
        err = body.get("error") or {}
        msg = err.get("message") if isinstance(err, dict) else str(err)
        msg = msg or f"Ошибка API ({r.status_code})."
        return jsonify({"ok": False, "error": msg}), 400

    try:
        content = body["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        return jsonify({"ok": False, "error": "Не удалось разобрать ответ модели."}), 502

    return jsonify({"ok": True, "solution": content})


@app.route("/")
def index():
    return send_from_directory(WEB_ROOT, "index.html")


@app.route("/<path:path>")
def static_or_asset(path: str):
    if path.startswith("api/"):
        abort(404)
    if ".." in path or path.startswith("/"):
        abort(404)
    full = os.path.normpath(os.path.join(WEB_ROOT, path))
    if not full.startswith(os.path.abspath(WEB_ROOT)):
        abort(404)
    try:
        return send_from_directory(WEB_ROOT, path)
    except FileNotFoundError:
        abort(404)


def _guess_lan_ipv4():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.6)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return None


def _default_host():
    if os.environ.get("HOST"):
        return os.environ["HOST"].strip()
    if os.environ.get("RENDER") or os.environ.get("FLY_APP_NAME") or os.environ.get("RAILWAY_ENVIRONMENT"):
        return "0.0.0.0"
    return "127.0.0.1"


def main():
    port = int(os.environ.get("PORT", "5050"))
    host = _default_host()
    print(f"Локально: http://127.0.0.1:{port}", file=sys.stderr)
    if host == "0.0.0.0":
        lip = _guess_lan_ipv4()
        if lip:
            print(f"Сеть Wi‑Fi/LAN: http://{lip}:{port}", file=sys.stderr)
        else:
            print("Сеть: задайте HOST=0.0.0.0 - узнайте IP через ipconfig и откройте http://IP:5050", file=sys.stderr)
    app.run(host=host, port=port, debug=False, threaded=True)


if __name__ == "__main__":
    main()
