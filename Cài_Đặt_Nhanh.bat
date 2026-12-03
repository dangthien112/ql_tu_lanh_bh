@echo off
chcp 65001 >nul
echo Đang khởi chạy chương trình cài đặt tự động...
powershell -ExecutionPolicy Bypass -NoProfile -File "%~dp0install.ps1"
pause
