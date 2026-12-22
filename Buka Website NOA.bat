@echo off
title Website NOA Omakase
cd /d "%~dp0"

rem Website sudah menyala di jendela lain: cukup buka lagi di browser.
curl -s --max-time 1 http://localhost:4173/ 2>nul | findstr /c:"NOA Omakase" >nul
if not errorlevel 1 (
  start "" http://localhost:4173/
  exit /b 0
)

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js belum terpasang di komputer ini.
  echo  Unduh versi LTS dari https://nodejs.org, pasang, lalu buka berkas ini lagi.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\vite" (
  echo  Menyiapkan untuk pertama kali, mohon tunggu sebentar...
  call npm ci --no-audit --no-fund
)
if not exist "dist\index.html" call npm run build

echo.
echo  Website NOA akan terbuka di browser Anda.
echo  Biarkan jendela ini terbuka selama melihat website.
echo  Tutup jendela ini untuk mematikannya.
echo.
call npm run preview -- --open
pause
