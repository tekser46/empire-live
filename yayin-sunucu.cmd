@echo off
rem Empire Live yapay zeka sunucu penceresi: yalniz karakter, oyunun ayri bir penceresinde (oyun penceresiyle ayni Chrome).
rem TikTok LIVE Studio'da "Pencere yakalama" kaynagi olarak eklenir ve kamera cercevesinin ustune konur.
rem Karakter data\avatar\sunucu.vrm dosyasindan gelir; agzini oynatmak icin oyun penceresinin acik olmasi gerekir.
cd /d "%~dp0"
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue)) { exit 1 }"
if errorlevel 1 (
  echo Oyun sunucusu kapali. Once yayin-penceresi.cmd calistirin.
  pause
  exit /b 1
)
start "" chrome --app="http://localhost:3001/?sunucu" --user-data-dir="%LOCALAPPDATA%\EmpireLive\yayin" --window-size=420,610 --window-position=3200,0 --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --disable-features=CalculateNativeWinOcclusion
