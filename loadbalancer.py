from flask import Flask, jsonify
from flask_cors import CORS
import requests
import itertools

app = Flask(__name__)
CORS(app)

# The 3 fake cloud servers
SERVERS = [
    {"name": "AWS", "url": "http://localhost:5001", "status": "online", "color": "#FF9900"},
    {"name": "Azure", "url": "http://localhost:5002", "status": "online", "color": "#0078D4"},
    {"name": "Google Cloud", "url": "http://localhost:5003", "status": "online", "color": "#34A853"},
]

# Manually crashed servers list
crashed = []

# Round robin counter
counter = itertools.cycle([0, 1, 2])

def get_next_server():
    # Keep trying until we find an online server
    for _ in range(3):
        index = next(counter)
        server = SERVERS[index]
        if server["name"] not in crashed:
            return server
    return None

@app.route('/send', methods=['GET'])
def send_request():
    server = get_next_server()
    if not server:
        return jsonify({"error": "All servers are down!"}), 503
    try:
        response = requests.get(f"{server['url']}/request", timeout=2)
        data = response.json()
        return jsonify({
            "routed_to": server["name"],
            "load": data["load"],
            "color": server["color"],
            "status": "success"
        })
    except:
        return jsonify({"error": f"{server['name']} not responding"}), 500

@app.route('/health', methods=['GET'])
def health_check():
    result = []
    for server in SERVERS:
        if server["name"] in crashed:
            result.append({
                "name": server["name"],
                "status": "offline",
                "load": 0,
                "color": server["color"]
            })
        else:
            try:
                response = requests.get(f"{server['url']}/health", timeout=2)
                data = response.json()
                result.append({
                    "name": server["name"],
                    "status": "online",
                    "load": data["load"],
                    "color": server["color"]
                })
            except:
                result.append({
                    "name": server["name"],
                    "status": "offline",
                    "load": 0,
                    "color": server["color"]
                })
    return jsonify(result)

@app.route('/crash/<name>', methods=['GET'])
def crash_server(name):
    if name not in crashed:
        crashed.append(name)
    return jsonify({"message": f"{name} has been crashed!", "crashed": crashed})

@app.route('/recover/<name>', methods=['GET'])
def recover_server(name):
    if name in crashed:
        crashed.remove(name)
        # Reset the server load too
        for server in SERVERS:
            if server["name"] == name:
                try:
                    requests.get(f"{server['url']}/reset", timeout=2)
                except:
                    pass
    return jsonify({"message": f"{name} has recovered!", "crashed": crashed})

@app.route('/recover_all', methods=['GET'])
def recover_all():
    crashed.clear()
    for server in SERVERS:
        try:
            requests.get(f"{server['url']}/reset", timeout=2)
        except:
            pass
    return jsonify({"message": "All servers recovered!"})

if __name__ == '__main__':
    app.run(port=5000)