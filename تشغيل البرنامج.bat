@echo off
chcp 65001 >nul
cd /d C:\Users\Waleed\barcode
set ELECTRON_RUN_AS_NODE=
start "" "C:\Users\Waleed\barcode\node_modules\electron\dist\electron.exe" "C:\Users\Waleed\barcode\dist-electron\main.js"
