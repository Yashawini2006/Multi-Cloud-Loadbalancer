# ☁️ Multi-Cloud Load Balancer Simulation

A simulation of a Multi-Cloud Load Balancer built using Python and Flask.

## 🔧 Tech Stack
- Python
- Flask
- HTML / CSS / JavaScript
- Chart.js

## 📌 Features
- Simulates AWS, Azure and Google Cloud servers
- Round Robin Load Balancing Algorithm
- Fault Tolerance — auto reroutes when a server crashes
- Live Load Monitoring Dashboard
- Real-time Line Chart and Donut Chart
- Request Log with timestamps

## ▶️ How To Run

### Install dependencies
pip install flask flask-cors requests

### Start all servers (open 4 terminals)
python servers/aws_server.py
python servers/azure_server.py
python servers/google_server.py
python loadbalancer.py

### Open Dashboard
Open dashboard/index.html in Chrome

## 👨‍💻 Developed By
[Your Name] — 2nd Year Cloud Computing Student