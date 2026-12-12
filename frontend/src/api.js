
import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

export const getAccounts = () => api.get("/accounts");
export const getAccount = (id) => api.get(`/accounts/${id}`);
export const depositMoney = (data) => api.post("/transactions/deposit", data);
export const withdrawMoney = (data) => api.post("/transactions/withdraw", data);

export default api;
