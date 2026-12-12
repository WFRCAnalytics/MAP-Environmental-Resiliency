@echo off
rem Stops the web map server that start-dev.bat started.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0dev-server.ps1" stop
