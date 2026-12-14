@echo off
rem Empire Live yayin penceresi: sunucu kapaliysa baslatir, oyunu dikey ve sekmesiz bir pencerede acar.
rem TikTok LIVE Studio bu pencereyi "Pencere yakalama" kaynagi olarak alir. Kucultulurse yayin-bekci.ps1 geri getirir.
cd /d "%~dp0"
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue)) { exit 1 }"
if errorlevel 1 (
  start "Empire Live sunucusu - kapatmayin" /min cmd /k pnpm start
  timeout /t 8 /nobreak >nul
)
start "" chrome --app=http://localhost:3001/ --user-data-dir="%LOCALAPPDATA%\EmpireLive\yayin" --window-size=574,1032 --window-position=2560,0 --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --disable-features=CalculateNativeWinOcclusion
start "" powershell -NoProfile -WindowStyle Hidden -File "%~dp0yayin-bekci.ps1"
