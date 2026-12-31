@echo off
title 2027 Planner - Personal Growth Dashboard
cd /d "%~dp0"
if not exist "dist\index.html" (
  echo Building 2027 Planner for first run...
  call npm.cmd run build
)
echo Starting 2027 Planner at http://localhost:4173 ...
start "" "http://localhost:4173"
node server.mjs
