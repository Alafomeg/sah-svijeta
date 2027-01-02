@echo off
title Editor karata
cd /d "%~dp0"
node alati/editor/server.js --otvori
if errorlevel 1 pause
