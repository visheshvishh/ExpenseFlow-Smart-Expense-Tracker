# ExpenseFlow — Smart Expense Tracker
<img width="1849" height="893" alt="Screenshot 2026-12-13 161033" src="https://github.com/user-attachments/assets/b684fd90-6e5e-41b2-8d56-c94e144f9c16" />
<img width="1551" height="782" alt="Screenshot 2026-12-13 161044" src="https://github.com/user-attachments/assets/d779bd1d-044c-4d13-b596-b10384aa6e58" />
<img width="1559" height="786" alt="Screenshot 2026-12-13 161107" src="https://github.com/user-attachments/assets/ad618866-36d4-423c-8d33-516966fe4ead" />
<img width="1512" height="822" alt="Screenshot 2026-12-13 161114" src="https://github.com/user-attachments/assets/cf0f097c-02ab-4f06-b108-9b9afcbbf19f" />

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
