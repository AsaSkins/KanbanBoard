const STORAGE_KEY = "kanbanBoards.v2";

let boards = load();
let currentBoardId = getFirstBoardId();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(boards));
}
function generateId(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}
function getFirstBoardId() {
  const ids = Object.keys(boards);
  return ids.length ? ids[0] : null;
}

const els = {
  boardList: document.getElementById("board-list"),
  addBoard: document.getElementById("add-board"),
  deleteBoard: document.getElementById("delete-board"),
  addColumn: document.getElementById("add-column"),
  addMultiColumns: document.getElementById("add-multi-columns"),
  columns: document.getElementById("columns"),
  boardTitle: document.getElementById("board-title"),
  exportBtn: document.getElementById("export-json"),
  importBtn: document.getElementById("import-json"),
  fileInput: document.getElementById("file-input"),
  batchDialog: document.getElementById("batch-dialog"),
  batchTitle: document.getElementById("batch-title"),
  batchText: document.getElementById("batch-text"),
  batchConfirm: document.getElementById("batch-confirm"),
};

function renderBoardList() {
  els.boardList.innerHTML = "";
  Object.entries(boards).forEach(([id, b]) => {
    const li = document.createElement("li");
    li.textContent = b.name || "Untitled Board";
    li.className = id === currentBoardId ? "active" : "";
    li.onclick = () => {
      currentBoardId = id;
      render();
    };
    els.boardList.appendChild(li);
  });
}

function render() {
  renderBoardList();

  const board = boards[currentBoardId];
  if (!board) {
    els.boardTitle.textContent = "No Board Selected";
    els.boardTitle.contentEditable = "false";
    els.columns.innerHTML = "";
    return;
  }

  els.boardTitle.contentEditable = "true";
  els.boardTitle.textContent = board.name || "Untitled Board";

  els.columns.innerHTML = "";

  board.columns.forEach((col, colIndex) => {
    const colWrapper = document.createElement("div");
    colWrapper.className = "column";
    colWrapper.dataset.colIndex = String(colIndex);

    const header = document.createElement("div");
    header.className = "column-header";

    const colHandle = document.createElement("span");
    colHandle.className = "drag-handle";
    colHandle.title = "Drag column";
    colHandle.textContent = "⋮⋮";
    colHandle.draggable = true;
    colHandle.ondragstart = (e) => {
      e.dataTransfer.setData(
        "text/plain",
        JSON.stringify({ type: "column", fromCol: colIndex, colId: col.id || null })
      );
      e.dataTransfer.effectAllowed = "move";
      colWrapper.classList.add("dragging");
    };
    colHandle.ondragend = () => colWrapper.classList.remove("dragging");

    const title = document.createElement("h3");
    title.className = "column-title";
    title.textContent = col.name || "Untitled";
    title.contentEditable = "true";
    title.spellcheck = false;
    title.draggable = false;
    title.oninput = () => {
      boards[currentBoardId].columns[colIndex].name = title.textContent.trim();
      save();
    };

    const actions = document.createElement("div");
    actions.className = "column-actions";

    const addCardBtn = document.createElement("button");
    addCardBtn.className = "ghost";
    addCardBtn.textContent = "+ Card";
    addCardBtn.onclick = () => addCard(colIndex);

    const addManyBtn = document.createElement("button");
    addManyBtn.className = "ghost";
    addManyBtn.textContent = "+ Many";
    addManyBtn.onclick = () =>
      openBatchDialog({
        title: `Add multiple cards to "${col.name || "Untitled"}"`,
        placeholder: "One card per line…",
        onConfirm: (lines) => {
          const cardsToAdd = lines
            .map((t) => t.trim())
            .filter(Boolean)
            .map((text) => ({ id: generateId("card"), text }));
          boards[currentBoardId].columns[colIndex].cards.push(...cardsToAdd);
          save();
          render();
        },
      });

    const deleteColBtn = document.createElement("button");
    deleteColBtn.className = "danger ghost";
    deleteColBtn.textContent = "×";
    deleteColBtn.title = "Delete column";
    deleteColBtn.onclick = () => {
      if (!confirm(`Delete column "${col.name || "Untitled"}"?`)) return;
      boards[currentBoardId].columns.splice(colIndex, 1);
      save();
      render();
    };

    actions.appendChild(addCardBtn);
    actions.appendChild(addManyBtn);
    actions.appendChild(deleteColBtn);

    header.appendChild(colHandle);
    header.appendChild(title);
    header.appendChild(actions);

    const cardsEl = document.createElement("div");
    cardsEl.className = "cards";
    cardsEl.dataset.colIndex = String(colIndex);
    cardsEl.ondragover = (e) => {
      const p = getDnDPayload(e);
      if (p?.type === "card") {
        e.preventDefault();
        cardsEl.classList.add("drag-over");
      }
    };
    cardsEl.ondragleave = () => cardsEl.classList.remove("drag-over");
    cardsEl.ondrop = (e) => {
      e.preventDefault();
      cardsEl.classList.remove("drag-over");
      handleDropOnCards(e, colIndex);
    };

    col.cards.forEach((card, cardIndex) => {
      const cardEl = document.createElement("div");
      cardEl.className = "card";
      cardEl.dataset.colIndex = String(colIndex);
      cardEl.dataset.cardIndex = String(cardIndex);

      const handle = document.createElement("span");
      handle.className = "drag-handle";
      handle.title = "Drag card";
      handle.textContent = "⋮⋮";
      handle.draggable = true;
      handle.ondragstart = (e) => {
        e.dataTransfer.setData(
          "text/plain",
          JSON.stringify({ type: "card", fromCol: colIndex, fromCard: cardIndex, cardId: card.id })
        );
        e.dataTransfer.effectAllowed = "move";
        cardEl.classList.add("dragging");
      };
      handle.ondragend = () => cardEl.classList.remove("dragging");

      const textEl = document.createElement("div");
      textEl.className = "card-text";
      textEl.contentEditable = "true";
      textEl.spellcheck = false;
      textEl.textContent = card.text || "";
      textEl.draggable = false;
      textEl.addEventListener("dragstart", (e) => e.preventDefault());
      textEl.oninput = () => {
        boards[currentBoardId].columns[colIndex].cards[cardIndex].text = textEl.textContent.trim();
        save();
      };

      const ca = document.createElement("div");
      ca.className = "card-actions";

      const dupBtn = document.createElement("button");
      dupBtn.className = "ghost";
      dupBtn.textContent = "Duplicate";
      dupBtn.onclick = () => {
        const copy = JSON.parse(JSON.stringify(card));
        copy.id = generateId("card");
        boards[currentBoardId].columns[colIndex].cards.splice(cardIndex + 1, 0, copy);
        save();
        render();
      };

      const delBtn = document.createElement("button");
      delBtn.className = "danger ghost";
      delBtn.textContent = "Delete";
      delBtn.onclick = () => {
        boards[currentBoardId].columns[colIndex].cards.splice(cardIndex, 1);
        save();
        render();
      };

      ca.appendChild(dupBtn);
      ca.appendChild(delBtn);

      cardEl.appendChild(handle);
      cardEl.appendChild(textEl);
      cardEl.appendChild(ca);

      cardEl.ondragover = (e) => {
        const p = getDnDPayload(e);
        if (p?.type === "card") {
          e.preventDefault();
          cardEl.classList.add("drag-over");
        }
      };
      cardEl.ondragleave = () => cardEl.classList.remove("drag-over");
      cardEl.ondrop = (e) => {
        e.preventDefault();
        cardEl.classList.remove("drag-over");
        handleDropOnCard(e, colIndex, cardIndex);
      };

      cardsEl.appendChild(cardEl);
    });

    colWrapper.appendChild(header);
    colWrapper.appendChild(cardsEl);
    els.columns.appendChild(colWrapper);
  });

  els.columns.ondragover = (e) => {
    const payload = getDnDPayload(e);
    if (payload?.type === "column") {
      e.preventDefault();
      els.columns.classList.add("drag-over");
    }
  };
  els.columns.ondragleave = () => els.columns.classList.remove("drag-over");
  els.columns.ondrop = (e) => {
    e.preventDefault();
    els.columns.classList.remove("drag-over");
    const payload = getDnDPayload(e);
    if (!payload || payload.type !== "column") return;

    const children = Array.from(els.columns.querySelectorAll(".column"));
    let targetIdx = children.length;
    for (let i = 0; i < children.length; i++) {
      const rect = children[i].getBoundingClientRect();
      const midpoint = rect.left + rect.width / 2;
      if (e.clientX < midpoint) {
        targetIdx = i;
        break;
      }
    }
    moveColumn(payload.fromCol, targetIdx);
  };
}

function getDnDPayload(e) {
  try {
    const raw = e.dataTransfer.getData("text/plain");
    if (!raw) return null;
    const payload = JSON.parse(raw);
    if (payload && (payload.type === "card" || payload.type === "column")) return payload;
    return null;
  } catch {
    return null;
  }
}
function moveColumn(fromIndex, toIndex) {
  const cols = boards[currentBoardId].columns;
  if (fromIndex === toIndex || fromIndex < 0 || fromIndex >= cols.length) return;
  const [moved] = cols.splice(fromIndex, 1);
  const insertAt = toIndex > fromIndex ? toIndex - 1 : toIndex;
  cols.splice(insertAt, 0, moved);
  save();
  render();
}
function handleDropOnCards(e, toCol) {
  const payload = getDnDPayload(e);
  if (!payload) return;
  if (payload.type === "card") {
    moveCard(payload.fromCol, payload.fromCard, toCol, boards[currentBoardId].columns[toCol].cards.length);
  }
}
function handleDropOnCard(e, toCol, toCardIndex) {
  const payload = getDnDPayload(e);
  if (!payload) return;
  if (payload.type === "card") {
    const rect = e.currentTarget.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    const insertIndex = toCardIndex + (after ? 1 : 0);
    moveCard(payload.fromCol, payload.fromCard, toCol, insertIndex);
  }
}
function moveCard(fromCol, fromCard, toCol, toCardIndex) {
  const board = boards[currentBoardId];
  const fromCards = board.columns[fromCol]?.cards;
  const toCards = board.columns[toCol]?.cards;
  if (!fromCards || !toCards) return;
  const [moved] = fromCards.splice(fromCard, 1);
  const insertAt = Math.min(Math.max(0, toCardIndex), toCards.length);
  toCards.splice(insertAt, 0, moved);
  save();
  render();
}

function ensureBoardExists() {
  if (currentBoardId && boards[currentBoardId]) return;
  const id = getFirstBoardId();
  if (id) {
    currentBoardId = id;
    return;
  }
  const newId = generateId("board");
  boards[newId] = { id: newId, name: "New Board", columns: [] };
  currentBoardId = newId;
  save();
}

function addBoard() {
  const id = generateId("board");
  boards[id] = { id, name: "Untitled Board", columns: [] };
  currentBoardId = id;
  save();
  render();
}
function deleteBoard() {
  if (!currentBoardId || !boards[currentBoardId]) return;
  const name = boards[currentBoardId].name || "Untitled Board";
  if (!confirm(`Delete board "${name}"? This cannot be undone.`)) return;
  delete boards[currentBoardId];
  currentBoardId = getFirstBoardId();
  save();
  render();
}
function addColumn() {
  const board = boards[currentBoardId];
  if (!board) return;
  board.columns.push({ id: generateId("col"), name: "New Column", cards: [] });
  save();
  render();
}
function addColumnsBulk(lines) {
  const board = boards[currentBoardId];
  if (!board) return;
  const newCols = lines
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => ({ id: generateId("col"), name, cards: [] }));
  board.columns.push(...newCols);
  save();
  render();
}
function addCard(colIndex) {
  const board = boards[currentBoardId];
  const col = board?.columns[colIndex];
  if (!col) return;
  col.cards.push({ id: generateId("card"), text: "New card" });
  save();
  render();
}

function openBatchDialog({ title, placeholder, onConfirm }) {
  if (!els.batchDialog) return;
  els.batchTitle.textContent = title || "Batch add";
  els.batchText.value = "";
  els.batchText.placeholder = placeholder || "One item per line…";
  if (els.batchDialog.showModal) {
    els.batchDialog.showModal();
  } else {
    alert("Your browser doesn't support dialog. Add items manually.");
    return;
  }

  els.batchConfirm.onclick = () => {
    const lines = els.batchText.value.split(/\r?\n/);
    els.batchDialog.close();
    if (typeof onConfirm === "function") onConfirm(lines);
  };
  els.batchDialog.addEventListener(
    "close",
    () => {
      els.batchConfirm.onclick = null;
    },
    { once: true }
  );
}

function exportJSON() {
  const data = JSON.stringify(boards, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "kanban.boards.json";
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function importJSONFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (typeof parsed !== "object" || Array.isArray(parsed) || !parsed) throw new Error("Invalid file");
      boards = parsed;
      currentBoardId = getFirstBoardId();
      save();
      render();
    } catch (err) {
      alert("Import failed: " + (err?.message || "Invalid JSON"));
    }
  };
  reader.readAsText(file);
}

function wireUI() {
  els.addBoard && (els.addBoard.onclick = addBoard);
  els.deleteBoard && (els.deleteBoard.onclick = deleteBoard);

  els.addColumn && (els.addColumn.onclick = addColumn);
  els.addMultiColumns &&
    (els.addMultiColumns.onclick = () =>
      openBatchDialog({
        title: "Add multiple columns",
        placeholder: "Backlog\nIn Progress\nReview\nDone",
        onConfirm: addColumnsBulk,
      }));

  if (els.boardTitle) {
    els.boardTitle.oninput = () => {
      const board = boards[currentBoardId];
      if (!board) return;
      board.name = els.boardTitle.textContent.trim();
      save();
      renderBoardList();
    };
  }

  els.exportBtn && (els.exportBtn.onclick = exportJSON);
  if (els.importBtn && els.fileInput) {
    els.importBtn.onclick = () => els.fileInput.click();
    els.fileInput.onchange = () => {
      const file = els.fileInput.files?.[0];
      if (file) importJSONFile(file);
      els.fileInput.value = "";
    };
  }
}

(function init() {
  ensureBoardExists();

  Object.values(boards).forEach((b) => {
    b.columns = Array.isArray(b.columns) ? b.columns : [];
    b.columns.forEach((c) => {
      c.cards = Array.isArray(c.cards) ? c.cards : [];
      if (!c.id) c.id = generateId("col");
      c.cards.forEach((card) => {
        if (!card.id) card.id = generateId("card");
        if (typeof card.text !== "string") card.text = String(card.text ?? "");
      });
    });
    if (!b.id) b.id = generateId("board");
  });
  save();

  wireUI();
  render();
})();

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    save();
  }
});
