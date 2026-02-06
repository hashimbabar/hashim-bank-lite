"use strict";

/*
  Hashim Bank Lite
  Front-end only demo.
  Stores state in localStorage to persist between refreshes.
*/

const STORAGE_KEY = "hashim_bank_lite_v1";

const els = {
  loginView: document.getElementById("loginView"),
  dashboardView: document.getElementById("dashboardView"),

  loginForm: document.getElementById("loginForm"),
  username: document.getElementById("username"),
  password: document.getElementById("password"),

  welcomeText: document.getElementById("welcomeText"),
  notice: document.getElementById("notice"),

  balanceValue: document.getElementById("balanceValue"),
  depositValue: document.getElementById("depositValue"),
  withdrawValue: document.getElementById("withdrawValue"),

  depositForm: document.getElementById("depositForm"),
  depositInput: document.getElementById("depositInput"),

  withdrawForm: document.getElementById("withdrawForm"),
  withdrawInput: document.getElementById("withdrawInput"),

  activityBody: document.getElementById("activityBody"),

  signOutBtn: document.getElementById("signOutBtn"),
  resetBtn: document.getElementById("resetBtn"),
};

function money(n) {
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function nowStamp() {
  const d = new Date();
  return d.toLocaleString();
}

function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function defaultState() {
  return {
    signedIn: false,
    user: "Guest",
    totals: {
      balance: 30000,
      deposited: 0,
      withdrawn: 0,
    },
    activity: [],
  };
}

let state = readState() || defaultState();

function setNotice(text, type) {
  els.notice.textContent = text || "";
  els.notice.classList.remove("ok", "bad");
  if (type === "ok") els.notice.classList.add("ok");
  if (type === "bad") els.notice.classList.add("bad");
}

function show(view) {
  const isDashboard = view === "dashboard";
  els.loginView.classList.toggle("hidden", isDashboard);
  els.dashboardView.classList.toggle("hidden", !isDashboard);
}

function render() {
  els.welcomeText.textContent = `Welcome, ${state.user}.`;

  els.balanceValue.textContent = money(state.totals.balance);
  els.depositValue.textContent = money(state.totals.deposited);
  els.withdrawValue.textContent = money(state.totals.withdrawn);

  // Activity table
  els.activityBody.innerHTML = "";
  const rows = state.activity.slice().reverse().slice(0, 12);

  if (rows.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="4" class="muted">No activity yet. Try a deposit or withdraw.</td>`;
    els.activityBody.appendChild(tr);
  } else {
    for (const item of rows) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${item.time}</td>
        <td>${item.type}</td>
        <td class="right">${money(item.amount)}</td>
        <td class="right">${money(item.balanceAfter)}</td>
      `;
      els.activityBody.appendChild(tr);
    }
  }
}

function parseAmount(inputEl) {
  const amount = parseFloat(inputEl.value);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100) / 100;
}

function addActivity(type, amount, balanceAfter) {
  state.activity.push({
    time: nowStamp(),
    type,
    amount,
    balanceAfter,
  });

  // Keep storage small
  if (state.activity.length > 200) {
    state.activity = state.activity.slice(-200);
  }
}

function deposit(amount) {
  state.totals.deposited += amount;
  state.totals.balance += amount;
  addActivity("Deposit", amount, state.totals.balance);
  setNotice(`Deposit successful: ${money(amount)}`, "ok");
}

function withdraw(amount) {
  if (amount > state.totals.balance) {
    setNotice("Insufficient balance for that withdrawal.", "bad");
    return false;
  }

  state.totals.withdrawn += amount;
  state.totals.balance -= amount;
  addActivity("Withdraw", amount, state.totals.balance);
  setNotice(`Withdrawal successful: ${money(amount)}`, "ok");
  return true;
}

function signIn(username) {
  state.signedIn = true;
  state.user = username;
  writeState(state);
  show("dashboard");
  render();
  setNotice("Signed in. Your account data is saved locally in this browser.", "ok");
}

function signOut() {
  state.signedIn = false;
  writeState(state);
  show("login");
  setNotice("", null);
}

function hardReset() {
  state = defaultState();
  writeState(state);
  show("login");
  render();
  setNotice("Account data reset.", "ok");
}

els.loginForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const user = els.username.value.trim();
  const pass = els.password.value.trim();

  if (user.length < 2) {
    setNotice("Username must be at least 2 characters.", "bad");
    return;
  }
  if (pass.length < 4) {
    setNotice("Password must be at least 4 characters.", "bad");
    return;
  }

  signIn(user);
});

els.depositForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const amount = parseAmount(els.depositInput);
  if (amount === null) {
    setNotice("Enter a valid deposit amount.", "bad");
    return;
  }

  deposit(amount);
  els.depositInput.value = "";
  writeState(state);
  render();
});

els.withdrawForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const amount = parseAmount(els.withdrawInput);
  if (amount === null) {
    setNotice("Enter a valid withdrawal amount.", "bad");
    return;
  }

  const ok = withdraw(amount);
  if (ok) {
    els.withdrawInput.value = "";
    writeState(state);
    render();
  }
});

els.signOutBtn.addEventListener("click", () => {
  signOut();
});

els.resetBtn.addEventListener("click", () => {
  const confirmReset = confirm("Reset all saved account data?");
  if (confirmReset) hardReset();
});

// Boot
if (state.signedIn) {
  show("dashboard");
} else {
  show("login");
}
render();
