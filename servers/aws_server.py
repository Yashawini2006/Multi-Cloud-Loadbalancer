from flask import Flask, jsonify
import random

app = Flask(__name__)

load = 0

@app.route('/request', methods=['GET'])
def handle_request():
    global load
    load += random.randint(5, 15)
    if load > 100:
        load = 100
    return jsonify({
        "server": "AWS",
        "status": "success",
        "load": load,
        "color": "#FF9900"
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "online", "server": "AWS", "load": load})

@app.route('/reset', methods=['GET'])
def reset():
    global load
    load = 0
    return jsonify({"status": "reset", "server": "AWS"})

if __name__ == '__main__':
    app.run(port=5001)