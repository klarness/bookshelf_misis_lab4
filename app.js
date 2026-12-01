const listKey = "reading.books";
const filterKey = "reading.filter";
const draftKey = "reading.draft";
const input = document.querySelector("#title");
const warning = document.querySelector("#warning");
const validation = document.querySelector("#validation");
const list = document.querySelector("ul");
const filters = [...document.querySelectorAll("[data-filter]")];

function readValue(storage, key) {
    try {
        return window[storage].getItem(key);
    } catch {
        warning.textContent = "Не удалось прочитать данные браузера.";
        return null;
    }
}

function saveValue(storage, key, value) {
    try {
        if (value === null) {
            window[storage].removeItem(key);
        } else {
            window[storage].setItem(key, value);
        }
    } catch {
        warning.textContent = "Не удалось сохранить изменения. Можно продолжить работу в этой вкладке.";
    }
}

function loadBooks() {
    const raw = readValue("localStorage", listKey);
    if (raw === null) return [];
    try {
        const items = JSON.parse(raw);
        const ids = new Set();
        if (!Array.isArray(items)) throw new Error();
        for (const book of items) {
            if (!book || typeof book.id !== "string" || !book.id.trim() ||
                ids.has(book.id) || typeof book.title !== "string" || !book.title.trim() ||
                !["pending", "read"].includes(book.status)) throw new Error();
            ids.add(book.id);
        }
        return items;
    } catch {
        warning.textContent = "Сохранённый список повреждён. Открыт пустой список.";
        return [];
    }
}

let books = loadBooks();
let filter = readValue("localStorage", filterKey);
if (!filters.some(button => button.dataset.filter === filter)) filter = "all";
input.value = readValue("sessionStorage", draftKey) ?? "";

function saveBooks() {
    saveValue("localStorage", listKey, JSON.stringify(books));
    render();
}

function render() {
    document.querySelector("#total").textContent = String(books.length).padStart(2, "0");
    list.replaceChildren();
    for (const button of filters) {
        button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
    }
    const visible = books.filter(book => filter === "all" || book.status === filter);
    document.querySelector("#empty").textContent = visible.length ? "" : "В этом списке пока нет книг.";
    for (const book of visible) {
        const row = document.createElement("li");
        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = book.status === "read";
        checkbox.setAttribute("aria-label", "Прочитано: " + book.title);
        checkbox.addEventListener("change", () => {
            book.status = checkbox.checked ? "read" : "pending";
            saveBooks();
        });
        const title = document.createElement("span");
        title.textContent = book.title;
        label.append(checkbox, title);
        const remove = document.createElement("button");
        remove.textContent = "Удалить";
        remove.setAttribute("aria-label", "Удалить: " + book.title);
        remove.addEventListener("click", () => {
            books = books.filter(item => item.id !== book.id);
            saveBooks();
        });
        row.append(label, remove);
        list.append(row);
    }
}

for (const button of filters) {
    button.addEventListener("click", () => {
        filter = button.dataset.filter;
        saveValue("localStorage", filterKey, filter);
        render();
    });
}

input.addEventListener("input", () => {
    validation.textContent = "";
    saveValue("sessionStorage", draftKey, input.value || null);
});

document.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    const title = input.value.trim();
    if (!title) {
        validation.textContent = "Введите название книги.";
        input.focus();
        return;
    }
    books.push({ id: crypto.randomUUID(), title, status: "pending" });
    input.value = "";
    validation.textContent = "";
    saveValue("sessionStorage", draftKey, null);
    saveBooks();
    input.focus();
});

render();
