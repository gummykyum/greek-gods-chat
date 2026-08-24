// Mount Olympus Chat - frontend logic

const godList = document.getElementById("god-list");
const messagesEl = document.getElementById("messages");
const form = document.getElementById("chat-form");
const input = document.getElementById("chat-input");
const sendBtn = form.querySelector("button");

let gods = [];          // roster fetched from the server
let currentGod = null;  // id of the god we're talking to
let history = {};       // conversation history per god: { zeus: [...], ... }

// ---------- Load the god roster ----------
async function loadGods() {
  const res = await fetch("/api/gods");
  const data = await res.json();
  gods = data.gods;

  godList.innerHTML = "";
  for (const god of gods) {
    const btn = document.createElement("button");
    btn.className = "god-btn";
    btn.innerHTML = `<span>${god.emoji}</span><span>${god.name}</span>`;
    btn.addEventListener("click", () => selectGod(god.id));
    btn.dataset.god = god.id;
    godList.appendChild(btn);
  }

  selectGod(gods[0].id); // start with the first god (Zeus)
}

function selectGod(id) {
  currentGod = id;
  const god = gods.find((g) => g.id === id);

  document.getElementById("god-emoji").textContent = god.emoji;
  document.getElementById("god-name").textContent = god.name;
  document.getElementById("god-title").textContent = god.title;

  document.querySelectorAll(".god-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.god === id)
  );

  renderHistory();
}

// ---------- Rendering ----------
function renderHistory() {
  messagesEl.innerHTML =
    '<div class="notice">You stand before the throne. Speak, mortal.</div>';
  for (const msg of history[currentGod] || []) {
    addBubble(msg.role === "user" ? "user" : "god", msg.content);
  }
}

function addBubble(kind, text) {
  const div = document.createElement("div");
  div.className = `msg ${kind}`;
  if (kind === "god") {
    const god = gods.find((g) => g.id === currentGod);
    div.innerHTML = `<div class="speaker">${god.emoji} ${god.name}</div>`;
    const body = document.createElement("div");
    body.textContent = text;
    div.appendChild(body);
  } else {
    div.textContent = text;
  }
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}

// ---------- Sending a message ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || !currentGod) return;

  input.value = "";
  sendBtn.disabled = true;

  if (!history[currentGod]) history[currentGod] = [];
  history[currentGod].push({ role: "user", content: text });
  addBubble("user", text);

  const waiting = addBubble("god", "...");
  waiting.querySelector("div:last-child").classList.add("thinking");

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ god: currentGod, messages: history[currentGod] }),
    });
    const data = await res.json();
    waiting.remove();

    if (!res.ok) {
      addBubble("error", data.error || "Something angered the gods.");
      history[currentGod].pop(); // let the user retry that message
    } else {
      history[currentGod].push({ role: "assistant", content: data.reply });
      addBubble("god", data.reply);
    }
  } catch (err) {
    waiting.remove();
    addBubble("error", "Could not reach Mount Olympus. Is the server running?");
    history[currentGod].pop();
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
});

// ---------- Reset the current conversation ----------
document.getElementById("reset-btn").addEventListener("click", () => {
  if (!currentGod) return;
  history[currentGod] = [];
  renderHistory();
});

loadGods();
