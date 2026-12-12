@echo off
rem Starts the web map on the first free port from 5173 up and opens it in the browser.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0dev-server.ps1" start
if errorlevel 1 pause
