
import { useEffect, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  History,
  Settings,
  Bell,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  TrendingUp,
  Menu,
  X,
  Send,
  ChevronRight,
} from "lucide-react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Accounts", icon: Wallet },
  { name: "Transfer Money", icon: ArrowLeftRight },
  { name: "Transactions", icon: History },
  { name: "Settings", icon: Settings },
];

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [accounts, setAccounts] = useState([]);
  const [account, setAccount] = useState("");
  const [balance, setBalance] = useState(0);

  const [transactions, setTransactions] = useState([]);
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [description, setDescription] = useState("");

  const [notice, setNotice] = useState("");
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(true);

  // FETCH TRANSACTIONS FROM DATABASE
  const fetchTransactions = async (accountId) => {
    if (!accountId) {
      setTransactions([]);
      return;
    }

    try {
      const response = await axios.get(
        `${API_URL}/accounts/${accountId}/transactions`
      );

      const formattedTransactions = response.data.map((item) => ({
        id: item.transaction_reference || item.id,
        name: item.description || item.transaction_type,
        type:
          item.transaction_type === "DEPOSIT"
            ? "Deposit"
            : item.transaction_type === "WITHDRAWAL"
              ? "Withdrawal"
              : "Transfer",
        date: item.created_at
          ? new Date(item.created_at).toLocaleString("en-IN")
          : "Date unavailable",
        amount: Number(item.amount),
      }));

      setTransactions(formattedTransactions);
    } catch (error) {
      console.error("Transaction history error:", error);
      setTransactions([]);
    }
  };

  // FETCH ACCOUNTS AND HISTORY
  const fetchAccounts = async () => {
    try {
      setApiError("");

      const response = await axios.get(`${API_URL}/accounts`);
      const data = response.data;

      setAccounts(data);

      if (data.length > 0) {
        const selected =
          data.find((item) => item.account_number === account) || data[0];

        setAccount(selected.account_number);

        const totalBalance = data.reduce(
          (sum, item) => sum + Number(item.balance || 0),
          0
        );

        setBalance(totalBalance);

        // Load transaction history from PostgreSQL
        await fetchTransactions(selected.id);
      } else {
        setBalance(0);
        setTransactions([]);
      }
    } catch (error) {
      console.error("Account API error:", error);

      setApiError(
        "Unable to connect to LedgerLock API. Please check your backend server."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD DATABASE DATA WHEN WEBSITE OPENS
  useEffect(() => {
    fetchAccounts();
  }, []);

  const selectedAccount = accounts.find(
    (item) => item.account_number === account
  );

  const changePage = (name) => {
    setPage(name);
    setMobileMenu(false);
    setNotice("");
  };

  // DEPOSIT / WITHDRAWAL / TRANSFER
  const submitTransaction = async (type) => {
    const value = Number(amount);

    if (!selectedAccount) {
      setNotice("Please select a valid account.");
      return;
    }

    if (!value || value <= 0) {
      setNotice("Please enter a valid amount.");
      return;
    }

    let endpoint = "";
    let payload = {};

    if (type === "Deposit") {
      endpoint = "/transactions/deposit";

      payload = {
        account_id: selectedAccount.id,
        amount: value,
        description: description || "Cash Deposit",
      };
    } else if (type === "Withdrawal") {
      endpoint = "/transactions/withdraw";

      payload = {
        account_id: selectedAccount.id,
        amount: value,
        description: description || "Cash Withdrawal",
      };
    } else if (type === "Transfer") {
      const receiver = accounts.find(
        (item) => item.account_number === recipient.trim()
      );

      if (!receiver) {
        setNotice("Recipient account not found in your accounts.");
        return;
      }

      if (receiver.id === selectedAccount.id) {
        setNotice("Sender and receiver accounts cannot be the same.");
        return;
      }

      endpoint = "/transactions/transfer";

      payload = {
        sender_account_id: selectedAccount.id,
        receiver_account_id: receiver.id,
        amount: value,
        description: description || "Account Transfer",
      };
    }

    try {
      await axios.post(`${API_URL}${endpoint}`, payload);

      // Refresh account balance and transaction history
      await fetchAccounts();

      setAmount("");
      setRecipient("");
      setDescription("");

      setNotice(`${type} successful! Saved in database.`);
    } catch (error) {
      console.error("Transaction error:", error);

      const detail = error.response?.data?.detail;

      setNotice(
        typeof detail === "string"
          ? detail
          : detail
            ? JSON.stringify(detail)
            : "Transaction failed. Check backend terminal."
      );
    }
  };

  const money = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const accountHolder = selectedAccount?.account_holder || "Tisha Gojiya";
  const accountNumber = selectedAccount?.account_number || "Not available";
  const accountType = selectedAccount?.account_type || "Savings";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">L</div>

          <div>
            <strong>LedgerLock</strong>
            <span>SMART BANKING</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>
        </div>

        <div className="nav-label">MENU</div>

        <nav>
          {navItems.map(({ name, icon: Icon }) => (
            <button
              key={name}
              onClick={() => changePage(name)}
              className={`nav-item ${page === name ? "active" : ""}`}
            >
              <Icon size={19} />
              <span>{name}</span>
              {page === name && <i />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✦</div>
            <strong>Need help?</strong>
            <p>We're here to help you with your banking.</p>

            <button
              onClick={() => setNotice("Support: support@ledgerlock.demo")}
            >
              Get support <ChevronRight size={15} />
            </button>
          </div>

          <div className="profile-mini">
            <div className="avatar">T</div>

            <div>
              <strong>{accountHolder}</strong>
              <span>Personal Account</span>
            </div>

            <Settings size={17} />
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="backdrop"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileMenu(true)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{page}</strong>
          </div>

          <div className="top-actions">
            <label className="search-box">
              <Search size={17} />
              <input placeholder="Search anything..." />
            </label>

            <button className="icon-button notification">
              <Bell size={19} />
              <i />
            </button>

            <div className="top-avatar">T</div>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">FRIDAY, DECEMBER 11, 2026</p>

              <h1>
                {page === "Dashboard" ? "Good evening, Tisha" : page}
              </h1>

              <p className="subtitle">
                {page === "Dashboard"
                  ? "Here's what's happening with your finances today."
                  : "Manage your banking activity in one simple place."}
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => changePage("Transfer Money")}
            >
              <Send size={16} /> Transfer money
            </button>
          </div>

          {apiError && (
            <div className="notice">
              {apiError}
              <button onClick={() => setApiError("")}>×</button>
            </div>
          )}

          {accounts.length > 0 && (
            <div className="notice">
              Connected to LedgerLock database ✓
              <button onClick={() => setApiError("")}>×</button>
            </div>
          )}

          {notice && (
            <div
              className="notice-overlay"
              onClick={() => setNotice("")}
            >
              <div
                className="notice-modal"
                role="alertdialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className="notice-close"
                  onClick={() => setNotice("")}
                >
                  ×
                </button>

                <div className="notice-icon">✦</div>

                <span className="notice-label">
                  LEDGERLOCK NOTIFICATION
                </span>

                <p>{notice}</p>

                <button
                  className="notice-confirm"
                  onClick={() => setNotice("")}
                >
                  Got it
                </button>
              </div>
            </div>
          )}

          {loading && (
            <div className="notice">
              Connecting to LedgerLock backend...
            </div>
          )}

          {page === "Dashboard" && (
            <>
              <section className="stats-grid">
                <div className="balance-card">
                  <div className="stat-top">
                    <span>Total account balance</span>

                    <span className="card-symbol">
                      <Wallet size={18} />
                    </span>
                  </div>

                  <h2>{money(balance)}</h2>

                  <div className="balance-foot">
                    <span className="positive">
                      <TrendingUp size={14} /> Database balance
                    </span>
                    <span>Updated just now</span>
                  </div>

                  <div className="card-decoration" />
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Income</span>

                    <span className="stat-icon green">
                      <ArrowDownLeft />
                    </span>
                  </div>

                  <h2>{money(30000)}</h2>

                  <p>
                    <span className="positive">↗ 12.8%</span>{" "}
                    <span>vs last month</span>
                  </p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Expenses</span>

                    <span className="stat-icon orange">
                      <ArrowUpRight />
                    </span>
                  </div>

                  <h2>{money(3699)}</h2>

                  <p>
                    <span className="muted">This month</span>
                  </p>
                </div>
              </section>

              <section className="quick-actions">
                <div>
                  <span className="section-kicker">QUICK ACTIONS</span>
                  <h3>What would you like to do?</h3>
                </div>

                <div className="action-buttons">
                  <button onClick={() => changePage("Deposit")}>
                    <span className="action-icon purple">
                      <Plus />
                    </span>
                    Deposit
                  </button>

                  <button onClick={() => changePage("Withdraw")}>
                    <span className="action-icon peach">
                      <ArrowUpRight />
                    </span>
                    Withdraw
                  </button>

                  <button onClick={() => changePage("Transfer Money")}>
                    <span className="action-icon blue">
                      <Send />
                    </span>
                    Transfer
                  </button>
                </div>
              </section>

              <section className="content-grid">
                <div className="panel transactions-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-kicker">YOUR ACTIVITY</span>
                      <h3>Recent transactions</h3>
                    </div>

                    <button
                      className="text-button"
                      onClick={() => changePage("Transactions")}
                    >
                      View all <ChevronRight size={15} />
                    </button>
                  </div>

                  <TransactionList
                    transactions={transactions.slice(0, 4)}
                    money={money}
                  />
                </div>

                <div className="panel account-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-kicker">YOUR WALLET</span>
                      <h3>My account</h3>
                    </div>

                    <CreditCard size={20} className="panel-icon" />
                  </div>

                  <div className="bank-card">
                    <div className="bank-card-top">
                      <span>LEDGERLOCK</span>
                      <CreditCard size={21} />
                    </div>

                    <div className="chip" />

                    <div className="account-number">
                      •••• &nbsp; •••• &nbsp; •••• &nbsp; 0001
                    </div>

                    <div className="bank-card-bottom">
                      <span>{accountHolder.toUpperCase()}</span>
                      <span>DEBIT</span>
                    </div>
                  </div>

                  <div className="account-detail">
                    <span>Account number</span>
                    <strong>{accountNumber}</strong>
                  </div>

                  <div className="account-detail">
                    <span>Account type</span>
                    <strong className="type-pill">{accountType}</strong>
                  </div>

                  <button
                    className="outline-button"
                    onClick={() => changePage("My Accounts")}
                  >
                    View account details <ChevronRight size={16} />
                  </button>
                </div>
              </section>
            </>
          )}

          {page === "My Accounts" && (
            <section className="panel page-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">ACCOUNT OVERVIEW</span>
                  <h3>Your accounts</h3>
                </div>

                <CreditCard />
              </div>

              {accounts.length === 0 ? (
                <p>No accounts found. Create an account using the API.</p>
              ) : (
                accounts.map((item) => (
                  <div key={item.id}>
                    <div className="account-large">
                      <div className="account-large-icon">
                        <Wallet />
                      </div>

                      <div>
                        <strong>{item.account_type} Account</strong>
                        <p>Account number: {item.account_number}</p>

                        <span className="type-pill">
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <strong className="account-large-balance">
                        {money(item.balance)}
                      </strong>
                    </div>

                    <div className="account-detail">
                      <span>Account holder</span>
                      <strong>{item.account_holder}</strong>
                    </div>

                    <div className="account-detail">
                      <span>Account type</span>
                      <strong>{item.account_type}</strong>
                    </div>

                    <div className="account-detail">
                      <span>Currency</span>
                      <strong>INR (₹)</strong>
                    </div>
                  </div>
                ))
              )}
            </section>
          )}

          {(page === "Deposit" ||
            page === "Withdraw" ||
            page === "Transfer Money") && (
            <section className="panel form-panel">
              <span className="section-kicker">MONEY MANAGEMENT</span>

              <h3>
                {page === "Deposit"
                  ? "Deposit money"
                  : page === "Withdraw"
                    ? "Withdraw money"
                    : "Transfer money"}
              </h3>

              <p className="subtitle">
                Enter the details below to continue.
              </p>

              <label className="field-label">Select account</label>

              <select
                value={account}
                onChange={(e) => {
                  const selectedNumber = e.target.value;
                  setAccount(selectedNumber);

                  const selected = accounts.find(
                    (item) => item.account_number === selectedNumber
                  );

                  if (selected) {
                    fetchTransactions(selected.id);
                  }
                }}
              >
                {accounts.map((item) => (
                  <option key={item.id} value={item.account_number}>
                    {item.account_number}
                  </option>
                ))}
              </select>

              {page === "Transfer Money" && (
                <>
                  <label className="field-label">
                    Recipient account number
                  </label>

                  <input
                    className="form-input"
                    placeholder="Enter recipient account"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                  />
                </>
              )}

              <label className="field-label">Amount (INR)</label>

              <div className="amount-input">
                <span>₹</span>

                <input
                  type="number"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <label className="field-label">
                Description (optional)
              </label>

              <input
                className="form-input"
                placeholder="What's this transaction for?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <button
                className="primary-button full-button"
                onClick={() =>
                  submitTransaction(
                    page === "Deposit"
                      ? "Deposit"
                      : page === "Withdraw"
                        ? "Withdrawal"
                        : "Transfer"
                  )
                }
              >
                {page === "Deposit"
                  ? "Deposit money"
                  : page === "Withdraw"
                    ? "Withdraw money"
                    : "Continue transfer"}

                <ChevronRight size={17} />
              </button>

              <p className="demo-warning">
                LedgerLock is a demonstration project. Transactions are
                processed and stored in its test database, not a real bank.
              </p>
            </section>
          )}

          {page === "Transactions" && (
            <section className="panel page-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">ACCOUNT ACTIVITY</span>
                  <h3>All transactions</h3>
                </div>

                <History />
              </div>

              <TransactionList
                transactions={transactions}
                money={money}
              />
            </section>
          )}

          {page === "Settings" && (
            <section className="panel page-panel">
              <span className="section-kicker">PREFERENCES</span>
              <h3>Profile settings</h3>

              <div className="settings-profile">
                <div className="avatar big">T</div>

                <div>
                  <strong>{accountHolder}</strong>
                  <p>Personal Account</p>
                </div>
              </div>

              {[
                ["Full name", accountHolder],
                ["Account number", accountNumber],
                ["Account type", accountType],
              ].map(([label, value]) => (
                <div className="account-detail" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </section>
          )}
        </div>

        <footer>
          © 2026 LedgerLock
          <span>Secure banking, simplified.</span>
        </footer>
      </main>
    </div>
  );
}

function TransactionList({ transactions, money }) {
  return (
    <div className="transaction-list">
      {transactions.length === 0 ? (
        <p className="subtitle">
          No transactions found for this account yet.
        </p>
      ) : (
        transactions.map((t) => (
          <div className="transaction-row" key={t.id}>
            <div
              className={`transaction-icon ${
                t.amount > 0 ? "income-icon" : "expense-icon"
              }`}
            >
              {t.amount > 0 ? (
                <ArrowDownLeft size={18} />
              ) : (
                <ArrowUpRight size={18} />
              )}
            </div>

            <div className="transaction-info">
              <strong>{t.name}</strong>

              <span>
                {t.date} · {t.id}
              </span>
            </div>

            <div
              className={`transaction-amount ${
                t.amount > 0 ? "positive" : ""
              }`}
            >
              {t.amount > 0 ? "+" : "−"}
              {money(Math.abs(t.amount))}

              <span>{t.type}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
