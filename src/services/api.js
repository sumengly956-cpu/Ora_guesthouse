import axios from "axios";
import { API_URL } from "../config";
import { getStoredUser } from "../utils/authStorage";

const api = axios.create({
  baseURL: API_URL,
});

// Sends "Authorization: Bearer <token>" on every request when logged in
api.interceptors.request.use((config) => {
  const user = getStoredUser();
  if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
  return config;
});

export default api;
