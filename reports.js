// ===============================
// reports.js
// Reports page: reads expenses from localStorage, renders charts (Chart.js),
// and exports PDF/CSV (jsPDF).
// ===============================

"use strict";

// ===== DOM REFERENCES =====
// Code review: keep all DOM queries at the top for readability and easier debugging.
// Assumption: this script is loaded with `defer` so elements exist when this runs.
const categoryPieChart = document.getElementById("categoryPieChart");
const monthlyBarChart  = document.getElementById("monthlyBarChart");
const exportPdfBtn     = document.getElementById("exportPdfBtn");
const exportCsvBtn     = document.getElementById("exportCsvBtn");


// ===== DATA + LOCAL STORAGE =====
// Code review: use the exact same key across all pages to share data via localStorage.
const STORAGE_KEY = "expensesList";
let expensesList = [];

// Initial load from localStorage.
// Code review: `getItem` returns `null` when the key does not exist (first run).
const json = localStorage.getItem(STORAGE_KEY);
if (json !== null) {
    // Code review: JSON.parse may throw if storage is corrupted; acceptable to keep simple in a learning project.
    expensesList = JSON.parse(json);
}


// ===== CHART INSTANCES =====
// Code review: store chart instances so you can destroy and redraw safely.
// Chart.js throws errors if you try to create a new chart on the same canvas without destroying the previous one.
let pieChartInstance = null;
let barChartInstance = null;


// ===== INITIAL PAGE RENDER =====
// Code review: start rendering once at load; re-rendering can be triggered later if needed.
renderReports();


// ===== MAIN RENDER FUNCTION =====
function renderReports() {

    // Code review: guard against empty data to avoid rendering meaningless charts or causing errors.
    if (!expensesList || expensesList.length === 0) {
        clearCharts();
        return;
    }

    // Build charts from the current in-memory list.
    buildCategoryPieChart();
    buildMonthlyBarChart();

    // Code review: wire up button handlers once during initial render.
    // Using `onclick` matches your project style (no addEventListener).
    exportPdfBtn.onclick = exportExpensesToPdf;
    exportCsvBtn.onclick = exportExpensesToCsv;
}


// ===== PIE CHART: TOTAL AMOUNT BY CATEGORY =====
function buildCategoryPieChart() {

    // Code review: plain object is enough for grouping totals by category.
    const totalsByCategory = {}; // Example: { "Food": 200, "Fuel": 150 }

    for (let i = 0; i < expensesList.length; i++) {

        const exp = expensesList[i];

        // Code review: fallback category prevents "undefined" labels in the chart.
        const cat = exp.category ? exp.category : "Category not defined";

        // Code review: always normalize to Number before summing.
        // If amount is invalid, skip the record.
        const amt = Number(exp.amount);
        if (isNaN(amt)) continue;

        // Code review: initialize bucket if missing.
        if (!totalsByCategory[cat]) {
            totalsByCategory[cat] = 0;
        }

        totalsByCategory[cat] += amt;
    }

    // Convert grouped totals into arrays for Chart.js.
    const labels = Object.keys(totalsByCategory);
    const data   = Object.values(totalsByCategory);

    // Code review: destroy previous chart instance before creating a new one.
    if (pieChartInstance) {
        pieChartInstance.destroy();
        pieChartInstance = null;
    }

    // Create the pie chart.
    pieChartInstance = new Chart(categoryPieChart, {
        type: "pie",
        data: {
            labels: labels,
            datasets: [{
                data: data
            }]
        }
    });
}


// ===== BAR CHART: TOTAL AMOUNT BY MONTH (YYYY-MM) =====
function buildMonthlyBarChart() {

    // Code review: group totals by "YYYY-MM" derived from the stored "YYYY-MM-DD" date string.
    const totalsByMonth = {}; // Example: { "2025-12": 300, "2025-11": 120 }

    for (let i = 0; i < expensesList.length; i++) {

        const exp = expensesList[i];

        // Code review: fallback for missing dates prevents runtime errors on substring().
        const monthKey = exp.date ? exp.date.substring(0, 7) : "ללא תאריך";

        const amt = Number(exp.amount);
        if (isNaN(amt)) continue;

        if (!totalsByMonth[monthKey]) {
            totalsByMonth[monthKey] = 0;
        }

        totalsByMonth[monthKey] += amt;
    }

    // Code review: sort keys so the bar chart is ordered chronologically.
    const labels = Object.keys(totalsByMonth).sort();

    // Build data array in the same order as labels.
    const data = [];
    for (let i = 0; i < labels.length; i++) {
        data.push(totalsByMonth[labels[i]]);
    }

    // Destroy previous instance before redraw.
    if (barChartInstance) {
        barChartInstance.destroy();
        barChartInstance = null;
    }

    
    // Create bar chart.
    barChartInstance = new Chart(monthlyBarChart, {
        type: "bar",
        data: {
            labels: labels,
            datasets: [{
                label: "Expense amount by month",
                data: data
            }]
        },
        options: {
            plugins: {
                legend: {
                    onClick: null // מבטל את קליק הלגנד
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}



// ===== EXPORT TO PDF (jsPDF) =====
function exportExpensesToPdf() {

    // Code review: quick guard for empty list.
    if (!expensesList || expensesList.length === 0) {
        alert("There are no export expenses");
        return;
    }

    // Code review: assumes jsPDF UMD is loaded and exposes window.jspdf.jsPDF.
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Title
    doc.setFontSize(16);
    doc.text("דו\"ח הוצאות", 10, 10);

    // Header row
    doc.setFontSize(10);
    let y = 20;
    doc.text("Date | Category | Description | Amount", 10, y);
    
    y += 8;

    // Code review: sort by date descending for a better report (newest first).
    const sorted = expensesList.slice().sort((a, b) => b.date.localeCompare(a.date));

    // Write rows
    for (let i = 0; i < sorted.length; i++) {

        const exp = sorted[i];

        // Code review: description may be empty; print "-" for readability.
        const line = `${exp.date} | ${exp.category} | ${exp.description || "-"} | ${Number(exp.amount).toFixed(2)}`;
        doc.text(line, 10, y);
        y += 7;

        // Page break
        if (y > 280) {
            doc.addPage();
            y = 20;
        }
    }

    // Save file
    doc.save("expenses.pdf");
}


// ===== EXPORT TO CSV =====
function exportExpensesToCsv() {

    if (!expensesList || expensesList.length === 0) {
        alert("There are no export expenses");
        return;
    }

    // Code review: CSV header matches the stored object fields.
    let csv = "id,category,description,amount,date\n";

    for (let i = 0; i < expensesList.length; i++) {

        const exp = expensesList[i];

        // Code review: escape quotes inside values to keep valid CSV.
        const safeCategory = String(exp.category).replace(/"/g, '""');
        const safeDesc     = String(exp.description || "").replace(/"/g, '""');

        csv += `${exp.id},"${safeCategory}","${safeDesc}",${Number(exp.amount)},${exp.date}\n`;
    }

    // Create downloadable file
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "expenses.csv";
    a.style.display = "none";

    // Code review: append/click/remove is a common pattern for triggering downloads.
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
}


// ===== CLEAR CHARTS =====
function clearCharts() {

    // Code review: always destroy charts before discarding references to prevent memory leaks.
    if (pieChartInstance) {
        pieChartInstance.destroy();
        pieChartInstance = null;
    }

    if (barChartInstance) {
        barChartInstance.destroy();
        barChartInstance = null;
    }
}
