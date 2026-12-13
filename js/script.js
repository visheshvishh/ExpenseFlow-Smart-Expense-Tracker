/* ExpenseFlow — local-first personal finance dashboard */
const CATEGORIES = ['Food','Travel','Shopping','Bills','Entertainment','Health','Other','Salary','Freelance','Investment'];
const EXPENSE_CATEGORIES = CATEGORIES.slice(0,7);
const INCOME_CATEGORIES = CATEGORIES.slice(7);
const CATEGORY_META = {
  Food:{icon:'utensils',color:'#16835e'},Travel:{icon:'plane',color:'#6c9b87'},
  Shopping:{icon:'shopping-bag',color:'#d39a46'},Bills:{icon:'receipt',color:'#8295a1'},
  Entertainment:{icon:'clapperboard',color:'#b58a72'},Health:{icon:'heart-pulse',color:'#c87970'},
  Other:{icon:'shapes',color:'#9a9f88'},Salary:{icon:'briefcase-business',color:'#16835e'},
  Freelance:{icon:'laptop',color:'#6c9b87'},Investment:{icon:'chart-no-axes-combined',color:'#d39a46'}
};
const STORAGE_KEYS = {transactions:'expenseflow_transactions_v1',budgets:'expenseflow_budgets_v1'};
let transactions = readStorage(STORAGE_KEYS.transactions, []);
let budgets = readStorage(STORAGE_KEYS.budgets, {});
let monthlyCharts = [];
let categoryCharts = [];
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function readStorage(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch (error) { console.warn(`Could not read ${key}`, error); return fallback; }
}
function persist() {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
}
function money(value) {
  return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(value)||0);
}
function dateOnly(date) { return new Date(`${date}T12:00:00`); }
function formatDate(date) { return dateOnly(date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}); }
function localDateString(date = new Date()) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0,10);
}
function escapeHTML(value='') {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function makeId() { return `tx_${Date.now()}_${Math.random().toString(36).slice(2,8)}`; }
function showToast(message, type='success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'error' : ''}`;
  toast.innerHTML = `<i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle-2'}"></i><span>${escapeHTML(message)}</span>`;
  $('#toastRegion').append(toast); refreshIcons();
  setTimeout(() => toast.remove(), 3200);
}
function refreshIcons() { if (window.lucide) window.lucide.createIcons(); }
function currentMonth() { return localDateString().slice(0,7); }
function isCurrentMonth(date) { return String(date).slice(0,7) === currentMonth(); }
function expenseTotal(list=transactions) { return list.filter(t=>t.type==='expense').reduce((sum,t)=>sum+t.amount,0); }
function incomeTotal(list=transactions) { return list.filter(t=>t.type==='income').reduce((sum,t)=>sum+t.amount,0); }
function getMonthlySeries() {
  const months=[];
  for(let i=5;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);months.push({key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,label:d.toLocaleDateString('en-IN',{month:'short'})});}
  return months.map(m=>({label:m.label,income:incomeTotal(transactions.filter(t=>t.date.startsWith(m.key))),expense:expenseTotal(transactions.filter(t=>t.date.startsWith(m.key)))}));
}
function categoryTotals(list=transactions) {
  const totals={}; list.filter(t=>t.type==='expense').forEach(t=>totals[t.category]=(totals[t.category]||0)+t.amount);
  return Object.entries(totals).sort((a,b)=>b[1]-a[1]);
}
function renderSummary() {
  const income=incomeTotal(), expenses=expenseTotal(), balance=income-expenses;
  $('#totalBalance').textContent=money(balance); $('#totalIncome').textContent=money(income);
  $('#totalExpenses').textContent=money(expenses); $('#totalSavings').textContent=money(balance);
  $('#navTransactionCount').textContent=transactions.length;
}
function renderTransactionRow(t, compact=false) {
  const meta=CATEGORY_META[t.category]||CATEGORY_META.Other;
  const icon=t.type==='income'?'arrow-down-left':meta.icon;
  const amountClass=t.type==='income'?'income':'expense';
  return `<tr>
    <td><div class="transaction-name"><span class="transaction-symbol"><i data-lucide="${icon}"></i></span><span><strong>${escapeHTML(t.title)}</strong><small>${escapeHTML(t.description|| (t.type==='income'?'Money received':'Purchase'))}</small></span></div></td>
    ${compact?'':`<td><span class="category-tag">${t.type==='income'?'Income':'Expense'}</span></td>`}
    <td><span class="category-tag">${escapeHTML(t.category)}</span></td><td>${formatDate(t.date)}</td>
    <td class="amount ${amountClass}">${t.type==='income'?'+':'−'}${money(t.amount)}</td>
    ${compact?'<td></td>':`<td><div class="row-actions"><button data-edit="${t.id}" aria-label="Edit ${escapeHTML(t.title)}"><i data-lucide="pencil"></i></button><button data-delete="${t.id}" aria-label="Delete ${escapeHTML(t.title)}"><i data-lucide="trash-2"></i></button></div></td>`}
  </tr>`;
}
function renderTransactions() {
  const recent=[...transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt).slice(0,5);
  $('#recentTransactions').innerHTML=recent.map(t=>renderTransactionRow(t,true)).join('');
  $('#recentEmpty').classList.toggle('hidden',transactions.length>0);
  $('#recentTransactions').closest('.table-scroll').classList.toggle('hidden',transactions.length===0);
  const query=$('#transactionSearch').value.trim().toLowerCase(), type=$('#typeFilter').value, category=$('#categoryFilter').value, sort=$('#sortFilter').value;
  let filtered=transactions.filter(t=>(!query||`${t.title} ${t.description||''} ${t.category}`.toLowerCase().includes(query))&&(type==='all'||t.type===type)&&(category==='all'||t.category===category));
  filtered.sort((a,b)=>sort==='newest'?(b.date.localeCompare(a.date)||b.createdAt-a.createdAt):(a.date.localeCompare(b.date)||a.createdAt-b.createdAt));
  $('#allTransactions').innerHTML=filtered.map(t=>renderTransactionRow(t,false)).join('');
  $('#transactionsEmpty').classList.toggle('hidden',filtered.length>0);
  $('#allTransactions').closest('.table-scroll').classList.toggle('hidden',filtered.length===0);
  $('#transactionCountLabel').textContent=`Showing ${filtered.length} of ${transactions.length} transaction${transactions.length===1?'':'s'}`;
  refreshIcons();
}
function createChart(canvasId, type, data, options) {
  const canvas=document.getElementById(canvasId); if(!canvas||!window.Chart)return null;
  const existing=Chart.getChart(canvas); if(existing)existing.destroy();
  return new Chart(canvas,{type,data,options});
}
function chartOptions() {
  return {responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{backgroundColor:'#1d3027',padding:11,displayColors:true,callbacks:{label:ctx=>`${ctx.dataset.label||ctx.label}: ${money(ctx.raw)}`}}},scales:{x:{grid:{display:false},border:{display:false},ticks:{color:'#98a49d',font:{family:'Manrope',size:9}}},y:{beginAtZero:true,grid:{color:'#edf1ee',drawTicks:false},border:{display:false},ticks:{color:'#a0aaa5',font:{family:'Manrope',size:9},callback:value=>value>=100000?`₹${(value/100000).toFixed(1)}L`:value>=1000?`₹${(value/1000).toFixed(0)}k`:`₹${value}`}}}};
}
function renderCharts() {
  if(!window.Chart)return;
  const series=getMonthlySeries(), labels=series.map(x=>x.label);
  const barData={labels,datasets:[{label:'Income',data:series.map(x=>x.income),backgroundColor:'#16835e',borderRadius:5,borderSkipped:false,maxBarThickness:18},{label:'Expenses',data:series.map(x=>x.expense),backgroundColor:'#b8d9c9',borderRadius:5,borderSkipped:false,maxBarThickness:18}]};
  const options=chartOptions();
  ['monthlyChart','monthlyChartFull'].forEach(id=>createChart(id,'bar',barData,options));
  const totals=categoryTotals(), colors=totals.map(([cat])=>(CATEGORY_META[cat]||CATEGORY_META.Other).color);
  const values=totals.map(([,amount])=>amount), names=totals.map(([cat])=>cat);
  const doughnutData={labels:names,datasets:[{data:values,backgroundColor:colors,borderWidth:3,borderColor:'#fff',hoverOffset:5}]};
  const donutOptions={responsive:true,maintainAspectRatio:false,cutout:'76%',plugins:{legend:{display:false},tooltip:{backgroundColor:'#1d3027',padding:10,callbacks:{label:ctx=>`${ctx.label}: ${money(ctx.raw)}`}}}};
  ['categoryChart','categoryChartFull'].forEach(id=>createChart(id,'doughnut',doughnutData,donutOptions));
  $('#donutTotal').textContent=money(expenseTotal());
  $('#categoryLegend').innerHTML=totals.length?totals.slice(0,6).map(([cat,amount])=>`<div class="legend-item"><i class="legend-color" style="background:${(CATEGORY_META[cat]||CATEGORY_META.Other).color}"></i><span>${escapeHTML(cat)}</span><strong>${Math.round(amount/(expenseTotal()||1)*100)}%</strong></div>`).join(''):'<div class="empty-mini">Add expenses to see your breakdown.</div>';
  const average=expenseTotal(transactions.filter(t=>{const d=new Date(`${t.date}T12:00:00`),now=new Date();const diff=(now.getFullYear()-d.getFullYear())*12+now.getMonth()-d.getMonth();return diff>=0&&diff<6;}))/6;
  $('#averageSpend').textContent=money(average);
  $('#topCategory').textContent=totals[0]?.[0]||'—';$('#topCategoryAmount').textContent=totals[0]?`${money(totals[0][1])} spent overall`:'No spending data yet';
}
function renderBudgets() {
  const spentByCategory={};transactions.filter(t=>t.type==='expense'&&isCurrentMonth(t.date)).forEach(t=>spentByCategory[t.category]=(spentByCategory[t.category]||0)+t.amount);
  const entries=Object.entries(budgets), totalBudget=entries.reduce((s,[,v])=>s+v,0), spent=Object.values(spentByCategory).reduce((s,v)=>s+v,0);
  $('#budgetTotal').textContent=money(totalBudget);$('#budgetSpent').textContent=money(spent);$('#budgetRemaining').textContent=money(totalBudget-spent);
  $('#budgetEmpty').classList.toggle('hidden',entries.length>0);
  $('#budgetGrid').innerHTML=entries.map(([cat,limit])=>{
    const amount=spentByCategory[cat]||0,pct=limit?amount/limit*100:0,over=pct>100,warning=pct>=80&&!over,meta=CATEGORY_META[cat]||CATEGORY_META.Other;
    return `<article class="budget-card"><div class="budget-card-top"><div class="budget-title"><span class="budget-icon"><i data-lucide="${meta.icon}"></i></span><strong>${escapeHTML(cat)}</strong></div><div class="row-actions"><button data-budget-edit="${escapeHTML(cat)}" aria-label="Edit ${escapeHTML(cat)} budget"><i data-lucide="pencil"></i></button><button data-budget-delete="${escapeHTML(cat)}" aria-label="Delete ${escapeHTML(cat)} budget"><i data-lucide="trash-2"></i></button></div></div><div class="budget-amounts"><strong>${money(amount)} <span>/ ${money(limit)}</span></strong><span>${Math.round(pct)}%</span></div><div class="progress-track"><div class="progress-fill ${over?'over':warning?'warning':''}" style="width:${Math.min(pct,100)}%"></div></div><div class="budget-card-bottom"><span>${money(Math.max(0,limit-amount))} remaining</span><span class="${over?'over-text':warning?'warning-text':''}">${over?'Over budget':warning?'Almost there':'On track'}</span></div></article>`;
  }).join('');
  refreshIcons();
}
function renderAll() {renderSummary();renderTransactions();renderCharts();renderBudgets();}
function openTransactionModal(transaction=null) {
  $('#transactionForm').reset();$('#transactionId').value=transaction?.id||'';
  $('#transactionModalTitle').textContent=transaction?'Edit transaction':'Add transaction';
  $('#transactionTitle').value=transaction?.title||'';$('#transactionAmount').value=transaction?.amount??'';
  $('#transactionDate').value=transaction?.date||localDateString();$('#transactionDescription').value=transaction?.description||'';
  const type=transaction?.type||'expense';$(`input[name="transactionType"][value="${type}"]`).checked=true;
  updateTypeOptions();populateTransactionCategories(type,transaction?.category);
  $('#modalOverlay').classList.remove('hidden');document.body.style.overflow='hidden';setTimeout(()=>$('#transactionTitle').focus(),80);
}
function closeTransactionModal() {$('#modalOverlay').classList.add('hidden');document.body.style.overflow='';}
function updateTypeOptions() {
  const type=$('input[name="transactionType"]:checked').value;
  $('#expenseOption').classList.toggle('selected',type==='expense');$('#incomeOption').classList.toggle('selected',type==='income');
  populateTransactionCategories(type);
}
function populateTransactionCategories(type,selected) {
  const options=type==='income'?INCOME_CATEGORIES:EXPENSE_CATEGORIES;
  $('#transactionCategory').innerHTML=options.map(cat=>`<option value="${cat}">${cat}</option>`).join('');
  if(selected&&options.includes(selected))$('#transactionCategory').value=selected;
}
function openBudgetModal(category=null) {
  $('#budgetForm').reset();$('#budgetOriginalCategory').value=category||'';
  $('#budgetModalTitle').textContent=category?'Edit budget':'Set a budget';
  $('#budgetCategory').disabled=Boolean(category);
  $('#budgetCategory').value=category||EXPENSE_CATEGORIES[0];$('#budgetAmount').value=category?budgets[category]:'';
  $('#budgetModalOverlay').classList.remove('hidden');document.body.style.overflow='hidden';
}
function closeBudgetModal() {$('#budgetModalOverlay').classList.add('hidden');document.body.style.overflow='';}
function navigate(page) {
  $$('.page-section').forEach(section=>section.classList.toggle('active',section.id===`page-${page}`));
  $$('.nav-link[data-page]').forEach(link=>link.classList.toggle('active',link.dataset.page===page));
  const title=page[0].toUpperCase()+page.slice(1);$('#breadcrumbTitle').textContent=title;
  if(page==='transactions')renderTransactions();if(page==='analytics')renderCharts();if(page==='budgets')renderBudgets();
  $('#sidebar').classList.remove('open');$('#mobileBackdrop').classList.remove('show');
}
function exportCSV() {
  if(!transactions.length){showToast('There are no transactions to export yet.','error');return;}
  const headers=['Title','Type','Category','Amount (INR)','Date','Description'];
  const rows=transactions.map(t=>[t.title,t.type,t.category,t.amount,t.date,t.description||'']);
  const csv=[headers,...rows].map(row=>row.map(value=>`"${String(value).replace(/"/g,'""')}"`).join(',')).join('\r\n');
  const blob=new Blob([`\uFEFF${csv}`],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=`expenseflow-transactions-${localDateString()}.csv`;link.click();URL.revokeObjectURL(url);showToast('Your CSV export is ready.');
}
function loadDemoData() {
  if((transactions.length||Object.keys(budgets).length)&&!confirm('Load demo data? This will replace your current transactions and budgets.'))return;
  const now=new Date(),date=(monthOffset,day)=>{const d=new Date(now.getFullYear(),now.getMonth()-monthOffset,day);return localDateString(d);};
  const samples=[
    ['Monthly salary','income','Salary',52000,0,1,'Monthly salary credit'],['Freelance website','income','Freelance',8500,0,5,'Landing page project'],['Grocery run','expense','Food',2450,0,3,'Weekly groceries'],['Electricity bill','expense','Bills',1680,0,6,'Monthly utility bill'],['Metro & cab','expense','Travel',920,0,8,'Commute'],['Dinner with friends','expense','Entertainment',1450,0,10,'Weekend dinner'],
    ['Monthly salary','income','Salary',52000,1,1,'Monthly salary credit'],['Online course','expense','Shopping',2999,1,4,'Learning resources'],['Groceries','expense','Food',3100,1,9,'Household shopping'],['Doctor visit','expense','Health',900,1,14,'Consultation'],['Freelance project','income','Freelance',6500,1,18,'Design work'],
    ['Monthly salary','income','Salary',50000,2,1,'Monthly salary credit'],['Weekend trip','expense','Travel',5800,2,7,'Travel and stay'],['Internet bill','expense','Bills',999,2,11,'Broadband'],['Dining','expense','Food',1850,2,19,'Restaurant'],['Investment return','income','Investment',1200,2,24,'Dividend received'],
    ['Monthly salary','income','Salary',50000,3,1,'Monthly salary credit'],['New headphones','expense','Shopping',3200,3,5,'Electronics'],['Groceries','expense','Food',2750,3,13,'Monthly supplies'],
    ['Monthly salary','income','Salary',48000,4,1,'Monthly salary credit'],['Movie night','expense','Entertainment',850,4,12,'Cinema'],['Electricity','expense','Bills',1450,4,16,'Utility bill'],
    ['Monthly salary','income','Salary',48000,5,1,'Monthly salary credit'],['Groceries','expense','Food',2300,5,8,'Household supplies'],['Cab rides','expense','Travel',700,5,18,'Local commute']
  ];
  transactions=samples.map(([title,type,category,amount,offset,day,description],i)=>({id:`demo_${i}`,title,type,category,amount,date:date(offset,day),description,createdAt:Date.now()+i}));
  budgets={Food:7000,Travel:5000,Shopping:4500,Bills:3500,Entertainment:3000,Health:2500};
  persist();renderAll();showToast('Demo workspace loaded successfully.');
}
function clearAllData() {
  if(!confirm('Clear all ExpenseFlow data from this browser? This cannot be undone.'))return;
  transactions=[];budgets={};persist();renderAll();showToast('All local data has been cleared.');
}
function init() {
  $('#todayDate').textContent=new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
  $('#transactionCategory').innerHTML=EXPENSE_CATEGORIES.map(c=>`<option>${c}</option>`).join('');
  $('#budgetCategory').innerHTML=EXPENSE_CATEGORIES.map(c=>`<option value="${c}">${c}</option>`).join('');
  $('#categoryFilter').innerHTML='<option value="all">All categories</option>'+CATEGORIES.map(c=>`<option value="${c}">${c}</option>`).join('');
  $('#monthlyChart')?.getContext('2d');renderAll();refreshIcons();
  $$('.nav-link[data-page]').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.page)));
  $$('[data-go]').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.go)));
  $('#openTransactionModal').addEventListener('click',()=>openTransactionModal());
  $('#transactionsAddBtn').addEventListener('click',()=>openTransactionModal());
  $('#emptyAddBtn').addEventListener('click',()=>openTransactionModal());
  $('#closeTransactionModal').addEventListener('click',closeTransactionModal);$('#cancelTransaction').addEventListener('click',closeTransactionModal);
  $('#modalOverlay').addEventListener('click',e=>{if(e.target.id==='modalOverlay')closeTransactionModal();});
  $$('input[name="transactionType"]').forEach(input=>input.addEventListener('change',updateTypeOptions));
  $('#transactionForm').addEventListener('submit',e=>{
    e.preventDefault();const id=$('#transactionId').value,type=$('input[name="transactionType"]:checked').value;
    const title=$('#transactionTitle').value.trim(),amount=Number($('#transactionAmount').value),date=$('#transactionDate').value;
    if(!title||!Number.isFinite(amount)||amount<=0||amount>100000000||!date){showToast('Please enter a valid title, amount and date.','error');return;}
    const record={id:id||makeId(),title,amount,type,category:$('#transactionCategory').value,date,description:$('#transactionDescription').value.trim(),createdAt:id?(transactions.find(t=>t.id===id)?.createdAt||Date.now()):Date.now()};
    if(id){transactions=transactions.map(t=>t.id===id?record:t);showToast('Transaction updated.');}
    else{transactions.push(record);showToast('Transaction added.');}
    persist();renderAll();closeTransactionModal();
  });
  $('#allTransactions').addEventListener('click',e=>{
    const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');
    if(edit){const item=transactions.find(t=>t.id===edit.dataset.edit);if(item)openTransactionModal(item);}
    if(del&&confirm('Delete this transaction? This action cannot be undone.')){transactions=transactions.filter(t=>t.id!==del.dataset.delete);persist();renderAll();showToast('Transaction deleted.');}
  });
  ['transactionSearch','typeFilter','categoryFilter','sortFilter'].forEach(id=>$('#'+id).addEventListener(id==='transactionSearch'?'input':'change',renderTransactions));
  $('#clearFiltersBtn').addEventListener('click',()=>{$('#transactionSearch').value='';$('#typeFilter').value='all';$('#categoryFilter').value='all';$('#sortFilter').value='newest';renderTransactions();});
  $('#exportCsvBtn').addEventListener('click',exportCSV);$('#overviewExport').addEventListener('click',exportCSV);$('#settingsExportBtn').addEventListener('click',exportCSV);
  $('#addBudgetBtn').addEventListener('click',()=>openBudgetModal());$('#budgetEmptyBtn').addEventListener('click',()=>openBudgetModal());
  $('#closeBudgetModal').addEventListener('click',closeBudgetModal);$('#cancelBudget').addEventListener('click',closeBudgetModal);
  $('#budgetModalOverlay').addEventListener('click',e=>{if(e.target.id==='budgetModalOverlay')closeBudgetModal();});
  $('#budgetForm').addEventListener('submit',e=>{
    e.preventDefault();const old=$('#budgetOriginalCategory').value,category=$('#budgetCategory').value,amount=Number($('#budgetAmount').value);
    if(!Number.isFinite(amount)||amount<=0||amount>100000000){showToast('Enter a valid budget amount.','error');return;}
    if(old&&old!==category)delete budgets[old];budgets[category]=amount;persist();renderBudgets();closeBudgetModal();showToast('Budget saved.');
  });
  $('#budgetGrid').addEventListener('click',e=>{
    const edit=e.target.closest('[data-budget-edit]'),del=e.target.closest('[data-budget-delete]');
    if(edit)openBudgetModal(edit.dataset.budgetEdit);
    if(del&&confirm(`Delete the ${del.dataset.budgetDelete} budget?`)){delete budgets[del.dataset.budgetDelete];persist();renderBudgets();showToast('Budget removed.');}
  });
  $('#settingsDemoBtn').addEventListener('click',loadDemoData);$('#clearDataBtn').addEventListener('click',clearAllData);
  $('#menuToggle').addEventListener('click',()=>{$('#sidebar').classList.add('open');$('#mobileBackdrop').classList.add('show');});
  $('#mobileBackdrop').addEventListener('click',()=>{$('#sidebar').classList.remove('open');$('#mobileBackdrop').classList.remove('show');});
  $('#notificationBtn').addEventListener('click',()=>showToast('You are all caught up.'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeTransactionModal();closeBudgetModal();$('#sidebar').classList.remove('open');$('#mobileBackdrop').classList.remove('show');}});
  // Re-render charts once Chart.js is available (script is loaded with defer).
  if(!window.Chart){setTimeout(()=>{if(window.Chart)renderCharts();},700);}
}
document.addEventListener('DOMContentLoaded',init);
