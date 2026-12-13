# ExpenseFlow — Smart Expense Tracker

ExpenseFlow is a responsive, local-first personal finance dashboard built with HTML, CSS, vanilla JavaScript, Chart.js and LocalStorage.

## Run locally
1. Extract the `expenseflow` folder.
2. Open it in VS Code.
3. Start `index.html` with the **Live Server** extension, or open the file directly in a modern browser.
4. Internet access is required for Google Fonts, Lucide icons and Chart.js CDN assets.

## Features
- Overview cards for balance, income, expenses and net savings.
- Interactive six-month cash-flow chart and category spending charts.
- Create, edit, delete, search, filter and sort transactions.
- Category-based monthly budgets with progress and warning states.
- CSV export for transaction records.
- Optional demo dataset (loading it replaces the current local dataset).
- Responsive desktop, tablet and mobile navigation.
- LocalStorage persistence; no account or backend required.

## Project structure
```text
expenseflow/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
└── README.md
```

## Data and privacy
Transactions and budgets are stored in this browser using LocalStorage. They are not synchronized between devices and may be removed when browser site data is cleared. Export a CSV backup before clearing browser data.
