import api from "./api";
import { USE_MOCK } from "../config";
import { loadDb, saveDb, wait } from "./mockDb";

// POST /api/auth/login  body: { email, password }  ->  { token, name, email, role }
export const loginRequest = async (email, password) => {
  if (USE_MOCK) {
    await wait();
    const user = loadDb().users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
    );
    if (!user) throw new Error("Wrong email or password.");
    if (!user.active) throw new Error("This account has been deactivated. Ask the manager for help.");
    return { token: `mock-token-${user.email}`, name: user.name, email: user.email, role: user.role };
  }
  const res = await api.post("/auth/login", { email, password });
  return res.data;
};

// POST /api/auth/register  body: { name, email, password }
export const registerRequest = async (name, email, password) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error("Email already in use");
    }
    db.users.push({
      id: db.nextUserId++,
      name: name.trim(),
      email: email.trim(),
      password,
      role: "USER",
      active: true,
      position: "",
      phone: "",
      address: "",
      nationalId: "",
      dateOfBirth: "",
      salary: "",
      emergencyName: "",
      emergencyPhone: "",
    });
    saveDb(db);
    return;
  }
  const res = await api.post("/auth/register", { name, email, password });
  return res.data;
};
