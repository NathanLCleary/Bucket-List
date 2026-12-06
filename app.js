"use strict";

const storageKey = "bucket-list.v1";
const elements = {
    addForm: document.querySelector("#add-item"),
    item: document.querySelector("#item"),
    editForm: document.querySelector("#edit-item"),
    editTitle: document.querySelector("#edit-title"),
    dialog: document.querySelector("#edit-dialog"),
    items: document.querySelector("#items"),
    count: document.querySelector("#count"),
    progress: document.querySelector("#progress"),
    empty: document.querySelector("#empty"),
    status: document.querySelector("#status"),
    filters: [...document.querySelectorAll("[data-filter]")]
};
let items = loadItems();
let activeFilter = "all";
let editingId;

function makeItem(title) {
    return { id: crypto.randomUUID(), title, done: false };
}

function loadItems() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (Array.isArray(saved)) {
            return saved.filter(item => item && typeof item.id === "string" && typeof item.title === "string");
        }
    } catch {
        // Continue with the earlier saved list if browser storage is unavailable or invalid.
    }

    return document.cookie.split(";").flatMap(cookie => {
        const match = cookie.trim().match(/^array[1-5]=(.*)$/);
        if (!match) return [];
        try {
            return decodeURIComponent(match[1]).split(",").map(title => title.trim()).filter(Boolean).map(makeItem);
        } catch {
            return [];
        }
    });
}

function save() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
        elements.status.textContent = "Browser storage is unavailable. Changes are saved for this session.";
    }
}

function action(label, item, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-label", `${label} ${item.title}`);
    button.addEventListener("click", onClick);
    return button;
}

function render() {
    renderProgress();
    const visible = items.filter(item => activeFilter === "all" || Boolean(item.done) === (activeFilter === "done"));
    elements.empty.hidden = visible.length > 0;
    elements.empty.textContent = items.length ? "No items in this view." : "Your list is empty.";
    const rows = visible.map(item => {
        const row = document.createElement("li");
        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = Boolean(item.done);
        checkbox.addEventListener("change", () => {
            item.done = checkbox.checked;
            save();
            if (activeFilter === "all") {
                renderProgress();
            } else {
                render();
                elements.filters.find(button => button.dataset.filter === activeFilter).focus();
            }
        });
        const title = document.createElement("span");
        title.textContent = item.title;
        label.append(checkbox, title);
        row.append(label, action("Edit", item, () => {
            editingId = item.id;
            elements.editTitle.value = item.title;
            elements.dialog.showModal();
        }), action("Remove", item, () => {
            items = items.filter(entry => entry.id !== item.id);
            save();
            render();
            elements.item.focus();
        }));
        return row;
    });
    elements.items.replaceChildren(...rows);
}

function renderProgress() {
    const done = items.filter(item => item.done).length;
    elements.count.textContent = `${done} of ${items.length} complete`;
    elements.progress.max = items.length || 1;
    elements.progress.value = done;
}

elements.addForm.addEventListener("submit", event => {
    event.preventDefault();
    const title = elements.item.value.trim();
    if (!title) return;
    items.push(makeItem(title));
    elements.addForm.reset();
    save();
    render();
    elements.item.focus();
});

elements.editForm.addEventListener("submit", event => {
    event.preventDefault();
    const title = elements.editTitle.value.trim();
    const item = items.find(entry => entry.id === editingId);
    if (!title || !item) return;
    item.title = title;
    elements.dialog.close();
    save();
    render();
    elements.item.focus();
});

document.querySelector("#cancel-edit").addEventListener("click", () => elements.dialog.close());
elements.filters.forEach(button => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    elements.filters.forEach(filter => filter.setAttribute("aria-pressed", String(filter === button)));
    render();
}));

render();
