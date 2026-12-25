@echo off

rem The services with example data for screenshots, in files of their own. Fill them with app\scripts\demo-data.js.
set DB=demo.db
set LOGS_FILE=demo.txt
set ONLINE_RECIPES_API_URL=http://127.0.0.1:3010

start /b node ..\app\scripts\demo\website.js
call .\run-air.bat
