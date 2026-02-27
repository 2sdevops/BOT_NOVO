@echo off
title Bot 2S - Inicializacao
cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -File "%~dp0start-bot.ps1" %*
pause
