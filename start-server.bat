@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo === Установка библиотек (один раз или после обновления) ===
py -m pip install -r requirements-server.txt -q
if errorlevel 1 (
  echo Ошибка: не найден Python. Установите с https://www.python.org/downloads/
  echo При установке отметьте "Add python.exe to PATH".
  pause
  exit /b 1
)

echo.
echo === Сервер запущен ===
echo Откройте в браузере:  http://127.0.0.1:5050
echo Остановить сервер: закройте это окно или нажмите Ctrl+C
echo.
echo Ключ API можно задать в этом окне перед запуском:
echo   set OPENAI_API_KEY=ваш_ключ
echo Если OpenAI пишет "Country not supported", на сайте выберите OpenRouter/Groq
echo и задайте, например:  set OPENAI_BASE_URL=https://openrouter.ai/api/v1
echo Телефон в той же Wi-Fi: используйте start-server-public.bat
echo.

py server.py
pause
