# Kanban Board (Vanilla JS)

A lightweight, browser-only Kanban board written in plain JavaScript, HTML, and CSS.  
Data is persisted to `localStorage`, no backend or frameworks required.

---
![Screenshot of Kanban board](screenshot.png)
---

## Features

- **Multiple Boards**
  - Create as many boards as you like
  - Switch between them from the sidebar
  - Export / import all boards as JSON

- **Columns**
  - Add, rename, delete, and reorder columns
  - Bulk-add multiple columns at once

- **Cards**
  - Add, rename, duplicate, delete, and reorder cards
  - Bulk-add multiple cards with the batch dialog
  - Drag and drop between columns or reorder within the same column

- **Persistence**
  - Automatically saved to `localStorage`
  - Export / import as `kanban.boards.json`

- **UI**
  - Dark/light theme via system preference
  - Minimal and responsive design
  - Keyboard niceties (`Ctrl+S` or `Cmd+S` saves silently)

---

## Usage

1. Clone or download this repo.
2. Open `index.html` in your browser.
3. Start adding boards, columns, and cards.

No build process, server, or dependencies required.

---

## Import / Export

- **Export:**  
  Click **Export** in the sidebar to download `kanban.boards.json`.

- **Import:**  
  Click **Import** and choose a valid `kanban.boards.json`.  
  This will replace your current boards.

---

## Limitations

- Drag & drop works on **desktop browsers** only.  
  (Mobile Safari and many touch devices don’t support HTML5 DnD for arbitrary elements.)
- No multi-user sync, everything is local to your browser.

---
