// ===============================
// app.js (Home Page)
// Expense Management: Add / Update / Delete + LocalStorage persistence
// Notes:
// - This file assumes it is loaded ONLY on index.html (home page).
// - Events are attached via HTML attributes (onsubmit/onclick) as requested.
// ===============================


// ===== ELEMENT REFERENCES =====
// Retrieve HTML elements by their IDs
"use strict";
const expenseForm       = document.getElementById("expenseForm");
const category          = document.getElementById("category");
const description       = document.getElementById("description");
const amount            = document.getElementById("amount");
const date              = document.getElementById("date");
const expenseId         = document.getElementById("expenseId"); // Hidden field used to detect "update mode"
const formError         = document.getElementById("formError");
const submitBtn         = document.getElementById("submitBtn");
const expensesTableBody = document.getElementById("expensesTableBody");


// ===== MAIN DATA ARRAY + LOCAL STORAGE KEY =====
const STORAGE_KEY = "expensesList";
let expensesList = [];


// ===== LOAD DATA FROM LOCAL STORAGE =====
// Simple load (no try/catch) — OK for a learning project.
// Code review note: If localStorage is corrupted, JSON.parse can throw.
const json = localStorage.getItem(STORAGE_KEY);
if (json !== null) {
    expensesList = JSON.parse(json);
}


// ===== INITIAL UI SETUP =====
// Render table first (shows saved data immediately)
displayExpenses();

// Reset form and set today's date as default.
// Code review note: todayStr is computed once on page load.
// If the page stays open across midnight, it won't update automatically (acceptable for this project).
expenseForm.reset();
formError.textContent = "";

const todayStr = getTodayDateString();
date.value = todayStr;
date.max = todayStr;

category.focus();


// ===== FORM SUBMIT HANDLER =====
// Connected from HTML: onsubmit=
function onExpenseFormSubmit(event) {

    // Prevent default form submission to avoid page reload
    if (event) event.preventDefault();

    // 
    // Code review note: This matches the HTML usage (event passed in).
    

    // Clear previous error message
    formError.textContent = "";

    // Read only what we need first (clean + clear)
    const categoryValue    = category.value.trim();
    const descriptionValue = description.value.trim();

    // Validation: If category is "Other" -> description is required
    // (HTML cannot enforce conditional required easily)
    if (categoryValue === "Other" && descriptionValue === "") {
        formError.textContent = "Description is required when category is 'Other'.";
        description.focus();
        return;
    }

    // Read remaining fields
    const amountValue = Number(amount.value);
    const dateValue   = date.value;

    // Validation: date must not be in the future
    // Code review note: We compare strings in YYYY-MM-DD format — safe for ordering.
    if (dateValue > todayStr) {
        formError.textContent = "Date cannot be in the future.";
        date.focus();
        return;
    }

    // Detect add vs update by the hidden ID field
    const idFromHidden = expenseId.value;

    if (idFromHidden !== "") {

        // ===== UPDATE EXISTING EXPENSE =====
        const idNum = Number(idFromHidden);

        // Find by id and update fields
        for (let i = 0; i < expensesList.length; i++) {
            if (expensesList[i].id === idNum) {
                expensesList[i].category = categoryValue;
                expensesList[i].description = descriptionValue;
                expensesList[i].amount = amountValue;
                expensesList[i].date = dateValue;
                break;
            }
        }

        // Switch button text back to "Add"
        submitBtn.textContent = "Add Expense";

    } else {

        // ===== ADD NEW EXPENSE =====
        const expense = {
            id: Date.now(), // Simple unique ID for a learning project
            category: categoryValue,
            description: descriptionValue,
            amount: amountValue,
            date: dateValue
        };

        expensesList.push(expense);
    }

    // Save once to localStorage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expensesList));

    // Refresh table
    displayExpenses();

    // Reset UI state (no helper function, per your preference)
    expenseForm.reset();
    formError.textContent = "";

    date.value = todayStr;
    date.max = todayStr;

    expenseId.value = "";
    category.focus();
}


// ===== TABLE RENDERING =====
// Builds the table content from expensesList
function displayExpenses() {

    expensesTableBody.innerHTML = "";

    for (let i = 0; i < expensesList.length; i++) {

        const item = expensesList[i];

        expensesTableBody.innerHTML += `
            <tr>
                <td>${i + 1}</td>
                <td>${item.category}</td>
                <td>${item.description || "-"}</td>
                <td>${Number(item.amount)}</td>
                <td>${item.date}</td>
                <td>
                    <button onclick="prepareUpdate(${i})">update</button>
                </td>
                <td>
                    <button onclick="deleteExpense(${i})">delete</button>
                </td>
            </tr>
        `;
    }
}


// ===== DELETE EXPENSE =====
// Deletes by index, saves once, re-renders table
function deleteExpense(index) {
    // Simple confirmation
    const confirmDelete = confirm("Are you sure you want to delete this expense?");
    if (!confirmDelete) {
        return;
}


    expensesList.splice(index, 1);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(expensesList));

    displayExpenses();
}


// ===== PREPARE UPDATE MODE =====
// Fills the form with row data and switches button label to "Update"
function prepareUpdate(index) {

    const item = expensesList[index];

    category.value    = item.category;
    description.value = item.description;
    amount.value      = item.amount;
    date.value        = item.date;

    // Store the expense id in the hidden field so submit knows it's an update
    expenseId.value = item.id;

    submitBtn.textContent = "Update Expense";

    formError.textContent = "";

    category.focus();
}


// ===== HELPER: GET TODAY AS YYYY-MM-DD =====
function getTodayDateString() {
    const t = new Date();
    const y = t.getFullYear();
    const m = (t.getMonth() + 1).toString().padStart(2, "0");
    const d = t.getDate().toString().padStart(2, "0");
    return `${y}-${m}-${d}`;
}
