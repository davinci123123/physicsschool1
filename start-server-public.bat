@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo !!! Режим доступа из сети, необходимо, чтобы телефон был в той же Wi-Fi сети, что и компьютер !!!
echo Будет слушать все интерфейсы. Не рекомендуется использовать в публичной сети без защиты.
echo.

set HOST=0.0.0.0

py -m pip install -r requirements-server.txt -q
if errorlevel 1 (
  echo Установите на свой компьютер Python. Официальный сайт: https://python.org
  pause
  exit /b 1
)

echo.
echo После старта в консоли появится адрес вида http://192.168.x.x:5050 - откройте его на телефоне.
echo Если не открывается: разрешите Python в брандмауэре Windows для порта 5050.
echo.
py server.py
pause
