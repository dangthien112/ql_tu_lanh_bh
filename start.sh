#!/bin/bash
echo "=================================================="
echo "Đang khởi động App Quản lý Tủ lạnh (Linux)..."
echo "==================================================

cd "$(dirname "$0")"

if [ ! -d "node_modules" ]; then
    echo "Đang cài đặt thư viện server..."
    npm install
fi

if [ ! -d "client/node_modules" ]; then
    echo "Đang cài đặt thư viện client..."
    cd client && npm install && cd ..
fi

echo ""
echo "Đang build giao diện và khởi động server..."
npm run dev
