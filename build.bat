@echo off
rem Membuat ulang dist/game.js setelah kode di folder js/ diubah (butuh Node.js)
if not exist node_modules call npm install
call npm run build
pause
