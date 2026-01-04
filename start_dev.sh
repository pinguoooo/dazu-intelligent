#!/bin/bash

# Dazhu Intelligent Management System - One-click Dev Starter

# Colors for better readability
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

# Get the directory where the script is located
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo -e "${BLUE}>>> Initializing Dazhu Intelligent System Dev Environment...${NC}"
echo -e "${BLUE}>>> Project Root: $PROJECT_ROOT${NC}"

# Function to cleanup background processes on exit
cleanup() {
    echo -e "\n${BLUE}>>> Stopping all services...${NC}"
    # Kill the entire process group to ensure children die
    kill $SERVER_PID $CLIENT_PID 2>/dev/null
    exit
}

# Trap CTRL+C (SIGINT) and SIGTERM
trap cleanup SIGINT SIGTERM

# Start Backend Server in a subshell to keep root directory consistent
echo -e "${GREEN}[1/2] Launching Backend Server (Port 3001)...${NC}"
(cd "$PROJECT_ROOT/server" && node server.js) &
SERVER_PID=$!

# Start Frontend Client in a subshell
echo -e "${GREEN}[2/2] Launching Frontend Client (Vite)...${NC}"
(cd "$PROJECT_ROOT/client" && npm run dev) &
CLIENT_PID=$!

echo -e "${BLUE}>>> All services are up and running!${NC}"
echo -e "Backend PID: $SERVER_PID"
echo -e "Frontend PID: $CLIENT_PID"
echo -e "Press ${GREEN}CTRL+C${NC} to stop both services."

# Keep current shell alive to monitor background processes
wait
