@echo off
chcp 65001 >nul 2>&1
title Quản lý Tủ lạnh Điểm trường
cls
echo.
echo ==================================================
echo    QUAN LY TU LANG DIEM TRUONG - Version 1.0.0
echo ==================================================
echo.
echo   Server dang khoi dong...
echo   Truy cap: http://localhost:3001
echo   Press Ctrl+C de dung server, hoac dong of nay de ket thuc.
echo.
echo ==================================================
echo.

:: Di chuyen den thu muc chay
cd /d "%~dp0"

:: Chạy server
start "RefriManager" refrigerator-manager.exe

:: Đợi 3 giây để server khởi động
timeout /t 3 /nobreak >nul

:: Mở trình duyệt
start "" http://localhost:3001

echo.
echo   Da khoi dong thanh cong!
echo   Trong suot thoi gian chay server, of nay se mo.
echo   Neu ban dong of nay, server van tiep tuc chay.
echo   De dung server, nhap Ctrl+C vao cua so RefriManager.
echo.
pause
