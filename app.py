import json
import os
from datetime import datetime
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

DATA_FILE = 'data.json'

def load_data():
    if not os.path.exists(DATA_FILE):
        # Initialize with empty data
        default_data = {
            "expenses": [],
            "users": [],
            "group_info": {
                "name": "Goa Trip 2025",
                "created": datetime.now().isoformat()
            }
        }
        save_data(default_data)
        return default_data
    
    try:
        with open(DATA_FILE, 'r') as f:
            return json.load(f)
    except:
        return {"expenses": [], "users": [], "group_info": {}}

def save_data(data):
    with open(DATA_FILE, 'w') as f:
        json.dump(data, f, indent=2)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/expenses', methods=['GET'])
def get_expenses():
    data = load_data()
    return jsonify(data['expenses'])

@app.route('/api/expenses', methods=['POST'])
def add_expense():
    data = load_data()
    new_expense = request.json
    new_expense['id'] = len(data['expenses']) + 1
    new_expense['date'] = datetime.now().isoformat()
    data['expenses'].append(new_expense)
    save_data(data)
    return jsonify({"message": "Expense added successfully", "id": new_expense['id']})

@app.route('/api/expenses/<int:expense_id>', methods=['DELETE'])
def delete_expense(expense_id):
    data = load_data()
    data['expenses'] = [exp for exp in data['expenses'] if exp['id'] != expense_id]
    save_data(data)
    return jsonify({"message": "Expense deleted successfully"})

@app.route('/api/users', methods=['GET'])
def get_users():
    data = load_data()
    return jsonify(data['users'])

@app.route('/api/users', methods=['POST'])
def add_user():
    data = load_data()
    new_user = request.json['name']
    if new_user not in data['users']:
        data['users'].append(new_user)
        save_data(data)
    return jsonify({"message": "User added successfully"})

@app.route('/api/balances', methods=['GET'])
def calculate_balances():
    data = load_data()
    expenses = data['expenses']
    users = data['users']
    
    if not users:
        return jsonify({})
    
    # Calculate balances
    balances = {user: 0 for user in users}
    
    for expense in expenses:
        amount = expense['amount']
        payer = expense['payer']
        participants = expense.get('participants', users)
        
        # Amount each person should pay
        per_person = amount / len(participants)
        
        # Payer gets credit for the full amount
        balances[payer] += amount
        
        # Each participant owes their share
        for participant in participants:
            balances[participant] -= per_person
    
    return jsonify(balances)

if __name__ == '__main__':
    import os
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=False)
