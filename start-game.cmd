@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "index.html" (
  echo Не найден файл index.html. Запустите игру из папки проекта.
  pause
  exit /b 1
)
start "" "%~dp0index.html"
