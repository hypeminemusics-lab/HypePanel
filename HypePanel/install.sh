#!/bin/bash

GREEN='\033[0;32m'
RED='\033[0;31m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'

DATA_FILE="panel_data.json"
[ ! -f "$DATA_FILE" ] && echo '{"admins":[],"nodes":[],"servers":[]}' > "$DATA_FILE"

show_banner() {
    clear
    echo -e "${RED}====================================================${NC}"
    echo -e "${RED}          HYPEPANEL - GAME SERVER HOSTING           ${NC}"
    echo -e "${CYAN}               Created by ItxHype                   ${NC}"
    echo -e "${RED}====================================================${NC}"
}

install_panel() {
    echo -e "${CYAN}[*] Checking Node.js & Dependencies...${NC}"
    if ! command -v node &> /dev/null; then
        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
        sudo apt-get install -y nodejs
    fi
    npm install
    echo -e "${GREEN}[+] Starting HypePanel Web Server on Port 3000...${NC}"
    node server.js
}

add_admin() {
    echo -e "\n${CYAN}--- Create Admin Account ---${NC}"
    read -p "Admin Username: " user
    read -p "Admin Email: " email
    read -s -p "Admin Password: " pass
    echo ""
    if [ -z "$user" ] || [ -z "$pass" ]; then
        echo -e "${RED}[!] Username and password cannot be empty.${NC}"
        sleep 2
        return
    fi
    USER_ENV="$user" EMAIL_ENV="$email" PASS_ENV="$pass" node -e '
      const fs = require("fs");
      const db = JSON.parse(fs.readFileSync("panel_data.json"));
      db.admins.push({ user: process.env.USER_ENV, email: process.env.EMAIL_ENV, pass: process.env.PASS_ENV });
      fs.writeFileSync("panel_data.json", JSON.stringify(db, null, 2));
    '
    echo -e "${GREEN}[+] Admin '$user' created successfully!${NC}"
    sleep 2
}

add_node() {
    echo -e "\n${CYAN}--- Add Game Server Node ---${NC}"
    read -p "Node Name (e.g., Node-01): " name
    read -p "Node IP / FQDN: " ip
    read -p "Total RAM (MB): " ram
    read -p "Total Disk (MB): " disk
    NAME_ENV="$name" IP_ENV="$ip" RAM_ENV="$ram" DISK_ENV="$disk" node -e '
      const fs = require("fs");
      const db = JSON.parse(fs.readFileSync("panel_data.json"));
      db.nodes.push({
        id: Date.now(),
        name: process.env.NAME_ENV || "Node-01",
        ip: process.env.IP_ENV || "127.0.0.1",
        ram: Number(process.env.RAM_ENV) || 8192,
        disk: Number(process.env.DISK_ENV) || 51200,
        status: "Online"
      });
      fs.writeFileSync("panel_data.json", JSON.stringify(db, null, 2));
    '
    echo -e "${GREEN}[+] Node '$name' ($ip) added!${NC}"
    sleep 2
}

wipe_all() {
    read -p "Type DELETE to wipe all panels, admins, nodes, and servers: " confirm
    if [ "$confirm" == "DELETE" ]; then
        echo '{"admins":[],"nodes":[],"servers":[]}' > "$DATA_FILE"
        echo -e "${RED}[!] Everything wiped.${NC}"
    else
        echo "Cancelled."
    fi
    sleep 2
}

while true; do
    show_banner
    echo "1) Install & Start HypePanel (Web Dashboard)"
    echo "2) Add Admin Account"
    echo "3) Add Game Node"
    echo "4) Delete Everything"
    echo "5) Exit"
    echo -e "${RED}====================================================${NC}"
    read -p "Select an option [1-5]: " choice

    case $choice in
        1) install_panel ;;
        2) add_admin ;;
        3) add_node ;;
        4) wipe_all ;;
        5) echo "Exiting HypePanel..."; exit 0 ;;
        *) echo -e "${RED}Invalid option!${NC}"; sleep 1 ;;
    esac
done
