# Cài đặt ứng dụng Quản lý Tủ lạnh Điểm trường
param(
    [string]$InstallDir = "C:\QuanLyTuLanh"
)

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  CÀI ĐẶT ỨNG DỤNG QUẢN LÝ TỦ LẠNH ĐIỂM TRƯỜNG" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# Kiểm tra quyền Admin
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[!] Vui long chay script nay voi quyen Administrator (Chuot phai -> Run with PowerShell as Administrator)." -ForegroundColor Red
    Read-Host "Nhan Enter de thoat..."
    exit
}

# 1. Tạo thư mục
Write-Host "[*] Dang tao thu muc cai dat tai: $InstallDir" -ForegroundColor Yellow
if (-not (Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}

# 2. Copy file exe
Write-Host "[*] Dang sao chep file chuong trinh..." -ForegroundColor Yellow
$sourceExe = Join-Path $PSScriptRoot "refrigerator-manager.exe"
$destExe = Join-Path $InstallDir "refrigerator-manager.exe"

if (Test-Path $sourceExe) {
    Copy-Item -Path $sourceExe -Destination $destExe -Force
} else {
    Write-Host "[!] Khong tim thay file refrigerator-manager.exe cung thu muc." -ForegroundColor Red
    Read-Host "Nhan Enter de thoat..."
    exit
}

# 3. Tạo Shortcut trên Desktop
Write-Host "[*] Dang tao Shortcut tren Desktop..." -ForegroundColor Yellow
$desktopPath = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktopPath "Quản lý Tủ lạnh Điểm trường.lnk"

$WScriptShell = New-Object -ComObject WScript.Shell
$Shortcut = $WScriptShell.CreateShortcut($shortcutPath)
$Shortcut.TargetPath = $destExe
$Shortcut.WorkingDirectory = $InstallDir
$Shortcut.Description = "Phần mềm Quản lý Tủ lạnh Điểm trường"
$Shortcut.Save()

# 4. Tạo Shortcut trong Start Menu
$startMenuPath = "$([Environment]::GetFolderPath('StartMenu'))\Programs"
$appStartMenuDir = Join-Path $startMenuPath "Quản lý Tủ lạnh"
if (-not (Test-Path $appStartMenuDir)) {
    New-Item -ItemType Directory -Path $appStartMenuDir -Force | Out-Null
}
$startMenuShortcut = Join-Path $appStartMenuDir "Quản lý Tủ lạnh.lnk"
$Shortcut2 = $WScriptShell.CreateShortcut($startMenuShortcut)
$Shortcut2.TargetPath = $destExe
$Shortcut2.WorkingDirectory = $InstallDir
$Shortcut2.Description = "Phần mềm Quản lý Tủ lạnh Điểm trường"
$Shortcut2.Save()

Write-Host "--------------------------------------------" -ForegroundColor Green
Write-Host "[+] CAI ĐAT THANH CONG!" -ForegroundColor Green
Write-Host "--------------------------------------------" -ForegroundColor Green
Write-Host " - Thu muc cai dat: $InstallDir" -ForegroundColor White
Write-Host " - Da tao bieu tuong (Icon) ngoai man hinh Desktop." -ForegroundColor White
Write-Host " - Ban co the bam vao icon ngoai Desktop de chay ung dung bat cu luc nao." -ForegroundColor White
Write-Host ""

$runNow = Read-Host "Ban co muon khoi dong ung dung ngay bay gio khong? (Y/N)"
if ($runNow -eq 'Y' -or $runNow -eq 'y') {
    Start-Process -FilePath $destExe
    Start-Sleep -Seconds 2
    Start-Process "http://localhost:3001"
}

Write-Host ""
Read-Host "Nhan Enter de hoan tat..."
