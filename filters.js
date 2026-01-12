// ===============================
// filters.js (Filters Page)
// Reads expenses from localStorage and filters them by:
// - Time: Year / Month / Day
// - Amount: Max amount
// Events are triggered from HTML attributes (onchange/onclick) as requested.
// ===============================


// ===== ELEMENT REFERENCES =====
// Variable names match the HTML id attributes
"use strict";
const filterYear      = document.getElementById("filterYear");
const filterMonth     = document.getElementById("filterMonth");
const filterDay       = document.getElementById("filterDay");
const maxAmount       = document.getElementById("maxAmount");
const filterTableBody = document.getElementById("filterTableBody");


// ===== MAIN DATA ARRAY + LOCAL STORAGE KEY =====
const STORAGE_KEY = "expensesList";
let expensesList = [];


// ===== LOAD DATA FROM LOCAL STORAGE =====
// Code review note: JSON.parse may throw if storage is corrupted (acceptable for learning project).
const json = localStorage.getItem(STORAGE_KEY);
if (json !== null) {
    expensesList = JSON.parse(json);
}


// ===== INITIAL PAGE SETUP =====
initFiltersPage();

function initFiltersPage() {

    // At page load: month/day are disabled until the correct selections are made
    filterMonth.disabled = true;
    filterDay.disabled = true;

    // Populate selects
    fillYearsOptions();
    fillDaysOptions();

    // Initial table shows ALL expenses (independent from home page table UI)
    renderFilterTable(expensesList);
}


// ===== FUNCTIONS CALLED FROM HTML (onchange / onclick) =====

function onYearChange() {

    // If no year selected -> lock month/day and reset their values
    if (filterYear.value === "") {
        filterMonth.value = "";
        filterDay.value = "";
        filterMonth.disabled = true;
        filterDay.disabled = true;
        return;
    }

    // Year selected -> enable month, keep day disabled until month is chosen
    filterMonth.disabled = false;
    filterDay.disabled = true;
    filterDay.value = "";
}

function onMonthChange() {

    // Defensive: if year is missing, restore locked state
    if (filterYear.value === "") {
        filterMonth.value = "";
        filterDay.value = "";
        filterMonth.disabled = true;
        filterDay.disabled = true;
        return;
    }

    // If month cleared -> lock day
    if (filterMonth.value === "") {
        filterDay.value = "";
        filterDay.disabled = true;
        return;
    }

    // Year + month selected -> enable day
    filterDay.disabled = false;
}

// Kept for HTML compatibility (filter action happens on button click)
function onDayChange() {}

// Kept for HTML compatibility (filter action happens on button click)
function onMaxAmountChange() {}


// ===== APPLY FILTERS (button click) =====

function applyFilters() {

    const yearValue  = filterYear.value;   // "YYYY" or ""
    const monthValue = filterMonth.value;  // "MM" or ""
    const dayValue   = filterDay.value;    // "DD" or ""

    // If empty -> Number("") is 0, which is fine for our logic
    const maxValue = Number(maxAmount.value);

    // Start from all expenses
    let filtered = expensesList;

    // --- Time filters ---
    if (yearValue !== "") {
        filtered = filtered.filter(exp => exp.date && exp.date.substring(0, 4) === yearValue);
    }

    if (yearValue !== "" && monthValue !== "") {
        filtered = filtered.filter(exp => exp.date && exp.date.substring(5, 7) === monthValue);
    }

    if (yearValue !== "" && monthValue !== "" && dayValue !== "") {
        filtered = filtered.filter(exp => exp.date && exp.date.substring(8, 10) === dayValue);
    }

    // --- Amount filter ---
    if (maxValue > 0) {
        filtered = filtered.filter(exp => Number(exp.amount) <= maxValue);
    }

    // Render results in the filters page table (independent UI from home page)
    renderFilterTable(filtered);
}


// ===== CLEAR FILTERS (button click) =====

function clearFilters() {
    // Only show confirmation if there are expenses to display
    if (expensesList.length > 0) {
        const confirmDelete =
            confirm("Are you sure you want to delete this expense?"); // Simple confirmation
        if (!confirmDelete) {
            return;
        }
    }
 
    
    // Reset inputs
    filterYear.value = "";
    filterMonth.value = "";
    filterDay.value = "";
    maxAmount.value = "";

    // Lock dependent selects
    filterMonth.disabled = true;
    filterDay.disabled = true;

    // Show all expenses again
    renderFilterTable(expensesList);
}


// ===== TABLE RENDERING (innerHTML only) =====

function renderFilterTable(list) {

    // Clear table body
    filterTableBody.innerHTML = "";

    // Sort by date (newest -> oldest). Works because format is YYYY-MM-DD.
    const sorted = list.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));

    // Build rows into one string, then inject once
    let html = "";

    for (let i = 0; i < sorted.length; i++) {

        const item = sorted[i];

        html += `
            <tr>
                <td>${i + 1}</td>
                <td>${item.category || "-"}</td>
                <td>${item.description || "-"}</td>
                <td>${Number(item.amount).toFixed(2)}</td>
                <td>${item.date || "-"}</td>
            </tr>
        `;
    }

    filterTableBody.innerHTML = html;
}


// ===== POPULATE YEAR OPTIONS (innerHTML only) =====

function fillYearsOptions() {

    // Collect years from existing expenses
    const yearsSet = new Set();

    for (let i = 0; i < expensesList.length; i++) {
        const exp = expensesList[i];
        if (exp.date && exp.date.length >= 4) {
            yearsSet.add(exp.date.substring(0, 4));
        }
    }

    const yearsArr = Array.from(yearsSet).sort();

    let html = `<option value="">Choose year</option>`;

    for (let i = 0; i < yearsArr.length; i++) {
        html += `<option value="${yearsArr[i]}">${yearsArr[i]}</option>`;
    }

    filterYear.innerHTML = html;
}


// ===== POPULATE DAY OPTIONS (01-31) (innerHTML only) =====

function fillDaysOptions() {

    let html = `<option value="">Choose day</option>`;

    for (let d = 1; d <= 31; d++) {
        const dd = d.toString().padStart(2, "0");
        html += `<option value="${dd}">${dd}</option>`;
    }

    filterDay.innerHTML = html;
}
