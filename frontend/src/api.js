
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://ledgerlock-c0xu.onrender.com",
});

export const getAccounts = () => api.get("/accounts");
export const getAccount = (id) => api.get(`/accounts/${id}`);
export const depositMoney = (data) => api.post("/transactions/deposit", data);
export const withdrawMoney = (data) => api.post("/transactions/withdraw", data);

export default api;
