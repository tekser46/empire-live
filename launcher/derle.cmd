@echo off
rem Empire Live baslaticisini (EmpireLive.exe) Windows'un kendi C# derleyicisiyle derler; ek program gerekmez.
cd /d "%~dp0.."
set CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe
if not exist "%CSC%" (
  echo C# derleyicisi bulunamadi: %CSC%
  exit /b 1
)
python launcher\simge.py 2>nul
set ICON=
if exist launcher\simge.ico set ICON=/win32icon:launcher\simge.ico
"%CSC%" /nologo /target:winexe /optimize+ /out:EmpireLive.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll %ICON% launcher\EmpireLive.cs
if errorlevel 1 exit /b 1
echo EmpireLive.exe hazir.
