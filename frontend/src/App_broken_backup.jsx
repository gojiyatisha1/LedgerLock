import { useEffect, useState } from "react";
import {
  signup,
  login,
  logout,
  getAccounts,
  getTransactions,
  depositMoney,
  withdrawMoney,
  transferMoney,
} from "./api";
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

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Accounts", icon: Wallet },
  { name: "Transfer Money", icon: ArrowLeftRight },
  { name: "Transactions", icon: History },
  { name: "Settings", icon: Settings },
];

const authInputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  marginTop: "8px",
  padding: "13px 14px",
  border: "1px solid #e2e6ec",
  borderRadius: "10px",
  outlineColor: "#d4775c",
  color: "#172b4d",
  fontSize: "14px",
};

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

  // AUTHENTICATION
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(localStorage.getItem("ledgerlock_token"))
  );
  const [authMode, setAuthMode] = useState("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

// FETCH TRANSACTIONS FROM DATABASE
const fetchTransactions = async (accountId) => {
  if (!accountId) {
    setTransactions([]);
    return;
  }

  try {
    const response = await getTransactions(accountId);

    const formattedTransactions = response.data.map((item) => ({
      id: item.transaction_reference || item.id,
      name: item.description || item.transaction_type,
      type:
        item.transaction_type === "DEPOSIT"
          ? "Deposit"
          : item.transaction_type === "WITHDRAWAL"
            ? "Withdrawal"
            : "Transfer",
    }));

    setTransactions(formattedTransactions);
  } catch (error) {
    console.error("Error fetching transactions:", error);
    setTransactions([]);
  }
};
    } catch (error) {
      console.error("Account API error:", error);

      if (error.response?.status === 401) {
        logout();
        setIsAuthenticated(false);
        setApiError("Your session expired. Please log in again.");
      } else {
        setApiError(
          "Unable to connect to LedgerLock API. Please check your backend server."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // LOAD DATABASE DATA ONLY WHEN A LOGIN TOKEN EXISTS
  useEffect(() => {
    if (localStorage.getItem("ledgerlock_token")) {
      fetchAccounts();
    } else {
      setLoading(false);
    }
  }, []);

  // LOGIN / SIGNUP
  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthError("");
    setAuthBusy(true);

    try {
      let response;

      if (authMode === "signup") {
        response = await signup({
          name: authName.trim(),
          email: authEmail.trim(),
          password: authPassword,
        });

        // If signup does not return a token, sign in immediately.
        if (!response.data?.access_token) {
          response = await login({
            email: authEmail.trim(),
            password: authPassword,
          });
        }
      } else {
        response = await login({
          email: authEmail.trim(),
          password: authPassword,
        });
      }        receiver_account_id: receiver.id,
        amount: value,
        description: description || "Account Transfer",
      };
    }

    try {
      if (type === "Deposit") {
        await depositMoney(payload);
      } else if (type === "Withdrawal") {
        await withdrawMoney(payload);
      } else if (type === "Transfer") {
        await transferMoney(payload);
      }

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
    `â‚¹${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const accountHolder = selectedAccount?.account_holder || currentUser?.name || "LedgerLock User";
  const accountNumber = selectedAccount?.account_number || "Not available";
  const accountType = selectedAccount?.account_type || "Savings";

  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "24px",
          background: "#f5f2ed",
          fontFamily: "inherit",
        }}
      >
        <form
          onSubmit={handleAuthSubmit}
          style={{
            width: "100%",
            maxWidth: "430px",
            padding: "36px",
            borderRadius: "22px",
            background: "#ffffff",
            boxShadow: "0 18px 55px rgba(20, 35, 60, 0.10)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "28px" }}>
            <div style={{ width: "44px", height: "44px", borderRadius: "14px", display: "grid", placeItems: "center", background: "#172b4d", color: "white", fontSize: "22px", fontWeight: 800 }}>L</div>
            <div>
              <strong style={{ display: "block", color: "#172b4d", fontSize: "22px" }}>LedgerLock</strong>
              <span style={{ color: "#8791a2", fontSize: "10px", letterSpacing: "2px" }}>SMART BANKING DEMO</span>
            </div>
          </div>

          <p style={{ margin: "0 0 8px", color: "#d4775c", fontSize: "11px", fontWeight: 700, letterSpacing: "1.5px" }}>WELCOME</p>
          <h1 style={{ margin: "0 0 8px", color: "#172b4d", fontSize: "28px" }}>
            {authMode === "login" ? "Log in to LedgerLock" : "Create your account"}
          </h1>
          <p style={{ margin: "0 0 24px", color: "#778196", fontSize: "14px" }}>
            {authMode === "login" ? "Enter your details to continue." : "Sign up to access your demo dashboard."}
          </p>

          {authMode === "signup" && (
            <label style={{ display: "block", marginBottom: "15px", color: "#263752", fontSize: "13px", fontWeight: 600 }}>
              Full name
              <input required minLength={2} maxLength={100} value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="Your full name" style={authInputStyle} />
            </label>
          )}

          <label style={{ display: "block", marginBottom: "15px", color: "#263752", fontSize: "13px", fontWeight: 600 }}>
            Email address
            <input required type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" style={authInputStyle} />
          </label>

          <label style={{ display: "block", marginBottom: "18px", color: "#263752", fontSize: "13px", fontWeight: 600 }}>
            Password
            <input required minLength={8} maxLength={128} type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="At least 8 characters" style={authInputStyle} />
          </label>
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
            <div className="help-icon">âœ¦</div>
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
            </button>            <div className="notice">
              Connected to LedgerLock database âœ“
              <button onClick={() => setApiError("")}>Ã—</button>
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
                  Ã—
                </button>

                <div className="notice-icon">âœ¦</div>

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
                    <span className="positive">â†— 12.8%</span>{" "}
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
              </section>                    <span className="action-icon blue">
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
                      â€¢â€¢â€¢â€¢ &nbsp; â€¢â€¢â€¢â€¢ &nbsp; â€¢â€¢â€¢â€¢ &nbsp; 0001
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
                <span>â‚¹</span>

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
          Â© 2026 LedgerLock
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
                {t.date} Â· {t.id}
              </span>
            </div>
 <div
              className={`transaction-amount ${
                t.amount > 0 ? "positive" : ""
              }`}
            >
              {t.amount > 0 ? "+" : "âˆ’"}
              {money(Math.abs(t.amount))}

              <span>{t.type}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
