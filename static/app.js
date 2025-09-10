// Register service worker for PWA
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/static/sw.js');
}

const API_BASE = window.location.origin + '/api';
let users = [];
let expenses = [];

// Initialize app - SIMPLIFIED
document.addEventListener('DOMContentLoaded', function() {
    // Hide loading screen immediately and show app
    const loadingScreen = document.getElementById('loading-screen');
    const mainApp = document.getElementById('main-app');
    
    if (loadingScreen) {
        loadingScreen.style.display = 'none';
    }
    if (mainApp) {
        mainApp.style.display = 'block';
    }
    
    // Initialize app
    setTimeout(() => {
        initializeApp();
        setupEventListeners();
    }, 100);
});

function initializeApp() {
    loadUsers();
    loadExpenses();
    updateStats();
}

function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    
    // Form submission
    const expenseForm = document.getElementById('expense-form');
    if (expenseForm) {
        expenseForm.addEventListener('submit', addExpense);
    }
    
    // Enter key for add user
    const userNameInput = document.getElementById('user-name');
    if (userNameInput) {
        userNameInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') addUser();
        });
    }
}

// Tab Management
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    const tabBtn = document.querySelector(`[data-tab="${tabName}"]`);
    const tabContent = document.getElementById(`${tabName}-tab`);
    
    if (tabBtn) tabBtn.classList.add('active');
    if (tabContent) tabContent.classList.add('active');
}

// Toast Notifications
function showToast(message, type = 'success') {
    console.log(`${type.toUpperCase()}: ${message}`); // Fallback to console
    
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas fa-${type === 'success' ? 'check' : 'exclamation'}-circle"></i> ${message}`;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 3000);
}

// Users Management
async function loadUsers() {
    try {
        const response = await fetch(`${API_BASE}/users`);
        users = await response.json();
        updateUsersDisplay();
        updatePayerOptions();
        updateParticipantsCheckboxes();
        updateStats();
    } catch (error) {
        showToast('Error loading users', 'error');
        console.error('Error loading users:', error);
    }
}

async function addUser() {
    const nameInput = document.getElementById('user-name');
    if (!nameInput) return;
    
    const name = nameInput.value.trim();
    
    if (!name) {
        showToast('Please enter a name', 'error');
        return;
    }
    
    if (users.includes(name)) {
        showToast('Friend already added', 'error');
        nameInput.value = '';
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/users`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({name: name})
        });
        
        if (response.ok) {
            nameInput.value = '';
            loadUsers();
            showToast(`${name} added to the trip!`);
        }
    } catch (error) {
        showToast('Error adding friend', 'error');
        console.error('Error adding user:', error);
    }
}

function updateUsersDisplay() {
    const usersList = document.getElementById('users-list');
    if (!usersList) return;
    
    if (users.length === 0) {
        usersList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-user-friends"></i>
                <h3>No friends added yet</h3>
                <p>Add your travel buddies to start splitting expenses!</p>
            </div>
        `;
        return;
    }
    
    usersList.innerHTML = users.map(user => `
        <div class="user-card">
            <i class="fas fa-user"></i>
            <span>${user}</span>
        </div>
    `).join('');
}

function updatePayerOptions() {
    const payerSelect = document.getElementById('payer');
    if (!payerSelect) return;
    
    payerSelect.innerHTML = '<option value="">Select who paid</option>' +
        users.map(user => `<option value="${user}">${user}</option>`).join('');
}

function updateParticipantsCheckboxes() {
    const container = document.getElementById('participants-checkboxes');
    if (!container) return;
    
    container.innerHTML = users.map(user => `
        <div class="checkbox-item">
            <input type="checkbox" id="participant-${user}" value="${user}" checked>
            <label for="participant-${user}">${user}</label>
        </div>
    `).join('');
}

// Expenses Management
async function addExpense(event) {
    event.preventDefault();
    
    const description = document.getElementById('description').value.trim();
    const amount = parseFloat(document.getElementById('amount').value);
    const payer = document.getElementById('payer').value;
    
    const participantCheckboxes = document.querySelectorAll('#participants-checkboxes input:checked');
    const participants = Array.from(participantCheckboxes).map(cb => cb.value);
    
    if (!description || !amount || !payer) {
        showToast('Please fill all required fields', 'error');
        return;
    }
    
    if (participants.length === 0) {
        showToast('Please select at least one person to split with', 'error');
        return;
    }
    
    const expense = {
        description: description,
        amount: amount,
        payer: payer,
        participants: participants
    };
    
    try {
        const response = await fetch(`${API_BASE}/expenses`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(expense)
        });
        
        if (response.ok) {
            document.getElementById('expense-form').reset();
            updateParticipantsCheckboxes();
            loadExpenses();
            showToast('Expense added successfully!');
        }
    } catch (error) {
        showToast('Error adding expense', 'error');
        console.error('Error adding expense:', error);
    }
}

async function loadExpenses() {
    try {
        const response = await fetch(`${API_BASE}/expenses`);
        expenses = await response.json();
        displayExpenses();
        loadBalances();
        updateStats();
    } catch (error) {
        showToast('Error loading expenses', 'error');
        console.error('Error loading expenses:', error);
    }
}

function displayExpenses() {
    const expensesList = document.getElementById('expenses-list');
    if (!expensesList) return;
    
    if (expenses.length === 0) {
        expensesList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-receipt"></i>
                <h3>No expenses yet</h3>
                <p>Start adding expenses to track your spending!</p>
            </div>
        `;
        return;
    }
    
    expensesList.innerHTML = expenses
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(expense => {
            const date = new Date(expense.date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            return `
                <div class="expense-item">
                    <div class="expense-header">
                        <div class="expense-title">${expense.description}</div>
                        <div class="expense-amount">₹${expense.amount.toFixed(2)}</div>
                    </div>
                    <div class="expense-details">
                        <strong>${expense.payer}</strong> paid for ${expense.participants.join(', ')}
                    </div>
                    <div class="expense-meta">
                        <span>${date}</span>
                        <button class="delete-btn" onclick="deleteExpense(${expense.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
}

async function deleteExpense(id) {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/expenses/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadExpenses();
            showToast('Expense deleted');
        }
    } catch (error) {
        showToast('Error deleting expense', 'error');
        console.error('Error deleting expense:', error);
    }
}

// Balances Management
async function loadBalances() {
    try {
        const response = await fetch(`${API_BASE}/balances`);
        const balances = await response.json();
        displayBalances(balances);
    } catch (error) {
        showToast('Error loading balances', 'error');
        console.error('Error loading balances:', error);
    }
}

function displayBalances(balances) {
    const balancesDiv = document.getElementById('balances');
    if (!balancesDiv) return;
    
    if (Object.keys(balances).length === 0) {
        balancesDiv.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-balance-scale"></i>
                <h3>No balances to show</h3>
                <p>Add some friends and expenses to see who owes what!</p>
            </div>
        `;
        return;
    }
    
    const balanceItems = Object.entries(balances)
        .sort(([,a], [,b]) => b - a)
        .map(([person, amount]) => {
            const roundedAmount = Math.round(amount * 100) / 100;
            let className, text;
            
            if (roundedAmount > 0) {
                className = 'balance-positive';
                text = `${person} should receive ₹${roundedAmount.toFixed(2)}`;
            } else if (roundedAmount < 0) {
                className = 'balance-negative';
                text = `${person} owes ₹${Math.abs(roundedAmount).toFixed(2)}`;
            } else {
                className = 'balance-zero';
                text = `${person} is all settled`;
            }
            
            return `<div class="balance-item ${className}">${text}</div>`;
        }).join('');
    
    balancesDiv.innerHTML = balanceItems;
}

// Stats Update
function updateStats() {
    const friendsCount = document.getElementById('friends-count');
    const expensesCount = document.getElementById('expenses-count');
    const totalAmount = document.getElementById('total-amount');
    const daysCount = document.getElementById('days-count');
    
    if (friendsCount) friendsCount.textContent = users.length;
    if (expensesCount) expensesCount.textContent = expenses.length;
    
    const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    if (totalAmount) totalAmount.textContent = `₹${total.toFixed(0)}`;
    
    const days = expenses.length > 0 ? Math.ceil(expenses.length / 3) : 1;
    if (daysCount) daysCount.textContent = days;
}

// Quick Add Modal Functions
function openQuickAdd() {
    const modal = document.getElementById('quick-add-modal');
    if (modal) modal.classList.add('active');
}

function closeQuickAdd() {
    const modal = document.getElementById('quick-add-modal');
    if (modal) modal.classList.remove('active');
}

function quickExpense(category, suggestedAmount) {
    const descInput = document.getElementById('description');
    const amountInput = document.getElementById('amount');
    
    if (descInput) descInput.value = category;
    if (amountInput) amountInput.value = suggestedAmount;
    
    closeQuickAdd();
    switchTab('expenses');
    showToast(`Quick ${category} expense ready!`);
}
