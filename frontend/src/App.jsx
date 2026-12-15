import { useEffect, useState } from "react";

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
  LogOut,
} from "lucide-react";

import {
  signup,
  login,
  logout,
  getAccounts,
  getTransactions,
  depositMoney,
  withdrawMoney,
  transferMoney,
  createAccount,
} from "./api";

import "./App.css";

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Accounts", icon: Wallet },
  { name: "Transfer Money", icon: ArrowLeftRight },
  { name: "Transactions", icon: History },
  { name: "Settings", icon: Settings },
];

function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("ledgerlock_user")) || null;
  } catch {
    return null;
  }
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem("ledgerlock_token")),
  );

  const [currentUser, setCurrentUser] = useState(getSavedUser);

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  const [page, setPage] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [accounts, setAccounts] = useState([]);
  const [account, setAccount] = useState("");
  const [balance, setBalance] = useState(0);

  // ADD ACCOUNT STATES
  const [showAddAccount, setShowAddAccount] = useState(false);

  const [accountLoading, setAccountLoading] = useState(false);

  const [newAccount, setNewAccount] = useState({
    account_number: "",
    account_type: "SAVINGS",
  });

  const [transactions, setTransactions] = useState([]);
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [description, setDescription] = useState("");

  // TRANSACTION PASSWORD MODAL
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [transactionPassword, setTransactionPassword] = useState("");
  const [pendingTransaction, setPendingTransaction] = useState("");
  const [transactionLoading, setTransactionLoading] = useState(false);

  const [notice, setNotice] = useState("");
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(true);

  // AUTH FORM INPUT
  const handleAuthChange = (e) => {
    setAuthForm({
      ...authForm,
      [e.target.name]: e.target.value,
    });
  };

  // LOGIN / SIGNUP
  const handleAuthSubmit = async (e) => {
    e.preventDefault();

    setAuthError("");
    setAuthMessage("");
    setAuthLoading(true);

    try {
      if (authMode === "signup") {
        await signup({
          name: authForm.name.trim(),
          email: authForm.email.trim(),
          password: authForm.password,
        });

        setAuthMode("login");
        setAuthForm({
          name: "",
          email: authForm.email.trim(),
          password: "",
        });

        setAuthMessage("Account created successfully! Please login.");
      } else {
        const response = await login({
          email: authForm.email.trim(),
          password: authForm.password,
        });

        const user = response.data.user;

        localStorage.setItem("ledgerlock_user", JSON.stringify(user));

        setCurrentUser(user);
        setIsAuthenticated(true);
        setPage("Dashboard");
      }
    } catch (error) {
      console.error("Authentication error:", error);

      const detail = error.response?.data?.detail;

      setAuthError(
        typeof detail === "string"
          ? detail
          : "Something went wrong. Please try again.",
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    logout();

    localStorage.removeItem("ledgerlock_user");

    setCurrentUser(null);
    setIsAuthenticated(false);

    setAccounts([]);
    setTransactions([]);
    setBalance(0);
    setAccount("");

    setAuthForm({
      name: "",
      email: "",
      password: "",
    });

    setAuthMode("login");
    setAuthError("");
    setAuthMessage("");
    setApiError("");
    setNotice("");
    setLoading(false);
  };

  // FETCH TRANSACTIONS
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

  // FETCH ACCOUNTS
  const fetchAccounts = async () => {
    try {
      setApiError("");

      const response = await getAccounts();
      const data = response.data;

      setAccounts(data);

      if (data.length > 0) {
        const selected =
          data.find((item) => item.account_number === account) || data[0];

        setAccount(selected.account_number);

        const totalBalance = data.reduce(
          (sum, item) => sum + Number(item.balance || 0),
          0,
        );

        setBalance(totalBalance);

        await fetchTransactions(selected.id);
      } else {
        setBalance(0);
        setTransactions([]);
      }
    } catch (error) {
      console.error("Account API error:", error);

      if (error.response?.status === 401) {
        setApiError("Your session has expired. Please login again.");
        handleLogout();
        return;
      }

      setApiError(
        "Unable to connect to LedgerLock API. Please check your backend.",
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD ACCOUNTS AFTER LOGIN
  useEffect(() => {
    if (isAuthenticated) {
      setLoading(true);
      fetchAccounts();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const selectedAccount = accounts.find(
    (item) => item.account_number === account,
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

    if (type === "Transfer") {
      const receiver = accounts.find(
        (item) => item.account_number === recipient.trim(),
      );

      if (!receiver) {
        setNotice("Recipient account not found in your accounts.");
        return;
      }

      if (receiver.id === selectedAccount.id) {
        setNotice("Sender and receiver accounts cannot be the same.");
        return;
      }
    }

    setPendingTransaction(type);
    setTransactionPassword("");
    setShowPasswordModal(true);
    setNotice("");
  };

  // CONFIRM TRANSACTION WITH PASSWORD
  const confirmTransaction = async (e) => {
    e.preventDefault();

    if (!transactionPassword) {
      setNotice("Please enter your password.");
      return;
    }

    setTransactionLoading(true);
    setNotice("");

    try {
      const value = Number(amount);

      if (pendingTransaction === "Deposit") {
        await depositMoney({
          account_id: selectedAccount.id,
          amount: value,
          password: transactionPassword,
          description: description || "Cash Deposit",
        });
      } else if (pendingTransaction === "Withdrawal") {
        await withdrawMoney({
          account_id: selectedAccount.id,
          amount: value,
          password: transactionPassword,
          description: description || "Cash Withdrawal",
        });
      } else if (pendingTransaction === "Transfer") {
        const receiver = accounts.find(
          (item) => item.account_number === recipient.trim(),
        );

        if (!receiver) {
          throw new Error("Recipient account not found.");
        }

        await transferMoney({
          sender_account_id: selectedAccount.id,
          receiver_account_id: receiver.id,
          amount: value,
          password: transactionPassword,
          description: description || "Account Transfer",
        });
      }

      await fetchAccounts();

      setAmount("");
      setRecipient("");
      setDescription("");
      setTransactionPassword("");
      setShowPasswordModal(false);
      setPendingTransaction("");

      setNotice(`${pendingTransaction} successful! Saved in database.`);
    } catch (error) {
      console.error("Transaction error:", error);

      const detail = error.response?.data?.detail;

      setNotice(
        typeof detail === "string"
          ? detail
          : error.message || "Transaction failed. Please try again.",
      );
    } finally {
      setTransactionPassword("");
      setTransactionLoading(false);
    }
  };

  const money = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const accountHolder =
    selectedAccount?.account_holder || currentUser?.name || "User";

  const accountNumber = selectedAccount?.account_number || "Not available";

  const accountType = selectedAccount?.account_type || "Savings";

  // LOGIN / SIGNUP SCREEN
  if (!isAuthenticated) {
    return (
      <div className="auth-screen">
        <style>{`
          .auth-screen {
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 24px;
            background: linear-gradient(135deg, #f4f0ff, #eef3ff);
            font-family: inherit;
          }
          .auth-card {
            width: 100%;
            max-width: 440px;
            padding: 38px;
            background: white;
            border-radius: 22px;
            box-shadow: 0 18px 60px rgba(40, 30, 80, 0.10);
          }
          .auth-brand {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 30px;
          }
          .auth-brand-mark {
            width: 46px;
            height: 46px;
            display: grid;
            place-items: center;
            background: #7654d8;
            color: white;
            border-radius: 14px;
            font-size: 23px;
            font-weight: 800;
          }
          .auth-brand strong {
            display: block;
            font-size: 21px;
            color: #29243c;
          }
          .auth-brand span {
            font-size: 10px;
            letter-spacing: 2px;
            color: #9189a6;
          }
          .auth-card h1 {
            font-size: 27px;
            margin-bottom: 8px;
            color: #29243c;
          }
          .auth-description {
            color: #858096;
            font-size: 14px;
            margin-bottom: 25px;
          }
          .auth-field {
            display: block;
            margin-bottom: 17px;
            color: #49445a;
            font-size: 13px;
            font-weight: 600;
          }
          .auth-field input {
            display: block;
            width: 100%;
            box-sizing: border-box;
            padding: 14px;
            margin-top: 8px;
            border: 1px solid #e5e1ef;
            border-radius: 10px;
            outline: none;
            font-size: 14px;
          }
          .auth-field input:focus {
            border-color: #7654d8;
          }
          .auth-submit {
            width: 100%;
            padding: 15px;
            border: none;
            border-radius: 11px;
            background: #7654d8;
            color: white;
            font-size: 15px;
            font-weight: 700;
            cursor: pointer;
            margin-top: 8px;
          }
          .auth-submit:disabled {
            opacity: .6;
            cursor: wait;
          }
          .auth-switch {
            text-align: center;
            color: #777187;
            font-size: 13px;
            margin-top: 22px;
          }
          .auth-switch button {
            border: none;
            background: none;
            color: #7654d8;
            font-weight: 700;
            cursor: pointer;
          }
          .auth-error, .auth-success {
            padding: 12px;
            border-radius: 9px;
            font-size: 13px;
            margin-bottom: 16px;
          }
          .auth-error {
            color: #b42318;
            background: #fff0ee;
          }
          .auth-success {
            color: #167447;
            background: #eaf8ef;
          }
          .auth-disclaimer {
            text-align: center;
            margin-top: 22px;
            color: #9892a5;
            font-size: 11px;
          }
        `}</style>

        <div className="auth-card">
          <div className="auth-brand">
            <div className="auth-brand-mark">L</div>
            <div>
              <strong>LedgerLock</strong>
              <span>SMART BANKING</span>
            </div>
          </div>

          <h1>
            {authMode === "login" ? "Welcome back!" : "Create your account"}
          </h1>

          <p className="auth-description">
            {authMode === "login"
              ? "Login to access your LedgerLock dashboard."
              : "Get started with your LedgerLock account."}
          </p>

          {authError && <div className="auth-error">{authError}</div>}

          {authMessage && <div className="auth-success">{authMessage}</div>}

          <form onSubmit={handleAuthSubmit}>
            {authMode === "signup" && (
              <label className="auth-field">
                Full name
                <input
                  name="name"
                  type="text"
                  placeholder="Enter your name"
                  value={authForm.name}
                  onChange={handleAuthChange}
                  minLength={2}
                  maxLength={100}
                  required
                />
              </label>
            )}

            <label className="auth-field">
              Email address
              <input
                name="email"
                type="email"
                placeholder="Enter your email"
                value={authForm.email}
                onChange={handleAuthChange}
                required
              />
            </label>

            <label className="auth-field">
              Password
              <input
                name="password"
                type="password"
                placeholder="Enter your password"
                value={authForm.password}
                onChange={handleAuthChange}
                minLength={8}
                maxLength={128}
                required
              />
            </label>

            <button
              className="auth-submit"
              type="submit"
              disabled={authLoading}
            >
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                  ? "Login"
                  : "Create account"}
            </button>
          </form>

          <div className="auth-switch">
            {authMode === "login"
              ? "Don't have an account? "
              : "Already have an account? "}

            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "login" ? "signup" : "login");
                setAuthError("");
                setAuthMessage("");
              }}
            >
              {authMode === "login" ? "Sign up" : "Login"}
            </button>
          </div>

          <p className="auth-disclaimer">
            LedgerLock is a student demonstration project. It does not provide
            real banking services.
          </p>
        </div>
      </div>
    );
  }

  // MAIN DASHBOARD
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">L</div>

          <div>
            <strong>LedgerLock</strong>
            <span>SMART BANKING</span>
          </div>

          <button className="mobile-close" onClick={() => setMobileMenu(false)}>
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
            <div className="avatar">
              {(currentUser?.name || "U").charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{currentUser?.name || "User"}</strong>
              <span>Personal Account</span>
            </div>

            <button
              title="Logout"
              onClick={handleLogout}
              style={{
                border: "none",
                background: "#fff0f0",
                color: "#dc2626",
                borderRadius: "10px",
                padding: "10px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <LogOut size={18} />
              <span style={{ fontSize: "12px", fontWeight: 600 }}>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <div className="backdrop" onClick={() => setMobileMenu(false)} />
      )}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileMenu(true)}>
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

            <div className="top-avatar">
              {(currentUser?.name || "U").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">LEDGERLOCK WORKSPACE</p>

              <h1>
                {page === "Dashboard"
                  ? `Good evening, ${currentUser?.name || "User"}`
                  : page}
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
            <div className="notice-overlay" onClick={() => setNotice("")}>
              <div
                className="notice-modal"
                role="alertdialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
              >
                <button className="notice-close" onClick={() => setNotice("")}>
                  ×
                </button>

                <div className="notice-icon">✦</div>

                <span className="notice-label">LEDGERLOCK NOTIFICATION</span>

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
            <div className="notice">Connecting to LedgerLock backend...</div>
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

              {/* ADD ACCOUNT BUTTON AND FORM START */}

              <div style={{ margin: "20px 0" }}>
                <button
                  className="primary-button"
                  onClick={() => setShowAddAccount(!showAddAccount)}
                >
                  <Plus size={17} /> Add Account
                </button>
              </div>

              {showAddAccount && (
                <form
                  className="form-panel"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setAccountLoading(true);

                    try {
                      await createAccount({
                        account_number: newAccount.account_number.trim(),
                        account_holder: currentUser.name,
                        account_type: newAccount.account_type,
                      });

                      setNewAccount({
                        account_number: "",
                        account_type: "SAVINGS",
                      });

                      setShowAddAccount(false);
                      await fetchAccounts();
                      setNotice("New account created successfully!");
                    } catch (error) {
                      setNotice(
                        error.response?.data?.detail ||
                          "Unable to create account.",
                      );
                    } finally {
                      setAccountLoading(false);
                    }
                  }}
                >
                  <label className="field-label">Account Number</label>
                  <input
                    className="form-input"
                    value={newAccount.account_number}
                    onChange={(e) =>
                      setNewAccount({
                        ...newAccount,
                        account_number: e.target.value,
                      })
                    }
                    minLength={5}
                    maxLength={20}
                    placeholder="Enter unique account number"
                    required
                  />

                  <label className="field-label">Account Type</label>
                  <select
                    value={newAccount.account_type}
                    onChange={(e) =>
                      setNewAccount({
                        ...newAccount,
                        account_type: e.target.value,
                      })
                    }
                  >
                    <option value="SAVINGS">Savings</option>
                    <option value="CURRENT">Current</option>
                  </select>

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={accountLoading}
                  >
                    {accountLoading ? "Creating..." : "Create Account"}
                  </button>
                </form>
              )}

              {/* ADD ACCOUNT BUTTON AND FORM END */}

              {/* YOUR EXISTING {accounts.length === 0 ? ...} CODE HERE */}

              {accounts.length === 0 ? (
                <p>No accounts found for this user yet.</p>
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

              <p className="subtitle">Enter the details below to continue.</p>

              <label className="field-label">Select account</label>

              <select
                value={account}
                onChange={(e) => {
                  const selectedNumber = e.target.value;
                  setAccount(selectedNumber);

                  const selected = accounts.find(
                    (item) => item.account_number === selectedNumber,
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

              <label className="field-label">Description (optional)</label>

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
                        : "Transfer",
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

              <TransactionList transactions={transactions} money={money} />
            </section>
          )}

          {page === "Settings" && (
            <section className="panel page-panel">
              <span className="section-kicker">PREFERENCES</span>
              <h3>Profile settings</h3>

              <div className="settings-profile">
                <div className="avatar big">
                  {(currentUser?.name || "U").charAt(0).toUpperCase()}
                </div>

                <div>
                  <strong>{currentUser?.name}</strong>
                  <p>{currentUser?.email}</p>
                </div>
              </div>

              {[
                ["Full name", currentUser?.name || "User"],
                ["Email", currentUser?.email || ""],
                ["Account number", accountNumber],
                ["Account type", accountType],
              ].map(([label, value]) => (
                <div className="account-detail" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}

              <button
                className="primary-button"
                onClick={handleLogout}
                style={{ marginTop: 24 }}
              >
                Logout
              </button>
            </section>
          )}
        </div>

        <footer>
          {showPasswordModal && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 9999,
                background: "rgba(0,0,0,0.65)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
              }}
            >
              <form
                onSubmit={confirmTransaction}
                style={{
                  width: "100%",
                  maxWidth: "420px",
                  padding: "28px",
                  borderRadius: "18px",
                  background: "var(--panel, #ffffff)",
                  color: "var(--text, #222222)",
                  boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
                }}
              >
                <div style={{ textAlign: "center", marginBottom: "20px" }}>
                  <div style={{ fontSize: "32px" }}>🔐</div>
                  <h2>Confirm Transaction</h2>
                  <p>Enter your login password to continue.</p>
                  <strong>{pendingTransaction}</strong>
                </div>

                <label
                  htmlFor="transaction-password"
                  style={{ display: "block", marginBottom: "8px" }}
                >
                  Login Password
                </label>

                <input
                  id="transaction-password"
                  type="password"
                  autoComplete="current-password"
                  value={transactionPassword}
                  onChange={(e) => setTransactionPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  disabled={transactionLoading}
                  style={{
                    width: "100%",
                    padding: "13px",
                    borderRadius: "9px",
                    border: "1px solid #999",
                    boxSizing: "border-box",
                    marginBottom: "14px",
                  }}
                />

                {notice && (
                  <p style={{ color: "#dc3545", fontSize: "14px" }}>{notice}</p>
                )}

                <button
                  type="submit"
                  className="primary-button full-button"
                  disabled={transactionLoading}
                >
                  {transactionLoading ? "Processing..." : "Confirm Transaction"}
                </button>

                <button
                  type="button"
                  className="secondary-button full-button"
                  disabled={transactionLoading}
                  onClick={() => {
                    setShowPasswordModal(false);
                    setTransactionPassword("");
                    setPendingTransaction("");
                    setNotice("");
                  }}
                  style={{ marginTop: "10px" }}
                >
                  Cancel
                </button>
              </form>
            </div>
          )}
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
        <p className="subtitle">No transactions found for this account yet.</p>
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
              className={`transaction-amount ${t.amount > 0 ? "positive" : ""}`}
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
