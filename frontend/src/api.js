
import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ledgerlock_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Authentication
export const signup = (data) => api.post("/signup", data);

export const login = async (data) => {
  const response = await api.post("/login", data);

  if (response.data.access_token) {
    localStorage.setItem(
      "ledgerlock_token",
      response.data.access_token
    );
  }

  return response;
};

export const logout = () => {
  localStorage.removeItem("ledgerlock_token");
};

// Accounts
export const getAccounts = () => api.get("/accounts");
export const getAccount = (id) => api.get(`/accounts/${id}`);

// Transactions
export const getTransactions = (id) =>
  api.get(`/accounts/${id}/transactions`);

export const depositMoney = (data) =>
  api.post("/transactions/deposit", data);

export const withdrawMoney = (data) =>
  api.post("/transactions/withdraw", data);

export const transferMoney = (data) =>
  api.post("/transactions/transfer", data);

export const createAccount = (data) => api.post("/accounts", data);
export default api;
