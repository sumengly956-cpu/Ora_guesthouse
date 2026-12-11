import api from "./api";
import { USE_MOCK } from "../config";
import { assertRole, currentDbUser, loadDb, logAction, saveDb, wait } from "./mockDb";

const ROLE_LIST = ["ADMIN", "STAFF", "USER"];
const ADMIN_EDITABLE = ["role", "position", "phone", "address", "nationalId", "dateOfBirth", "emergencyName", "emergencyPhone"];

const toPublic = (u) => {
  const copy = { ...u };
  delete copy.password;
  return copy;
};

const toSalary = (v) => (v === "" || v === null || v === undefined ? "" : Number(v));

const checkDetails = (db, data, id) => {
  if (!data.name?.trim()) throw new Error("Enter a name.");
  if (!/^\S+@\S+\.\S+$/.test(data.email ?? "")) throw new Error("Enter a valid email.");
  const taken = db.users.some((u) => u.id !== id && u.email.toLowerCase() === data.email.trim().toLowerCase());
  if (taken) throw new Error("That email is already used by another account.");
  if (data.role && !ROLE_LIST.includes(data.role)) throw new Error("Choose a valid role.");
};

// Never allow the guesthouse to end up with no active administrator
const keepOneAdmin = (db, target, stillActiveAdmin) => {
  if (target.role === "ADMIN" && target.active && !stillActiveAdmin) {
    const others = db.users.filter((u) => u.id !== target.id && u.role === "ADMIN" && u.active);
    if (others.length === 0) throw new Error("At least one active administrator is required.");
  }
};

// ----- Admin: manage staff and users -----

// GET /api/admin/users
export const getUsers = async () => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    assertRole(db, ["ADMIN"]);
    return db.users.map(toPublic);
  }
  return (await api.get("/admin/users")).data;
};

// POST /api/admin/users
export const createUser = async (data) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    assertRole(db, ["ADMIN"]);
    checkDetails(db, data);
    if (!data.password || data.password.length < 8) throw new Error("The password needs at least 8 characters.");
    const user = {
      id: db.nextUserId++,
      active: true,
      name: data.name.trim(),
      email: data.email.trim(),
      password: data.password,
      role: data.role || "STAFF",
      salary: toSalary(data.salary),
      ...Object.fromEntries(ADMIN_EDITABLE.filter((k) => k !== "role").map((k) => [k, data[k] ?? ""])),
    };
    db.users.push(user);
    logAction(db, `Added ${user.name} as ${user.role.toLowerCase()}`);
    saveDb(db);
    return toPublic(user);
  }
  return (await api.post("/admin/users", data)).data;
};

// PUT /api/admin/users/{id}
export const updateUser = async (id, data) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    const actor = assertRole(db, ["ADMIN"]);
    const target = db.users.find((u) => u.id === id);
    if (!target) throw new Error("User not found.");
    checkDetails(db, data, id);
    const newRole = data.role || target.role;
    if (target.id === actor.id && newRole !== target.role) throw new Error("You cannot change your own role.");
    if (target.id === actor.id && data.email.trim().toLowerCase() !== target.email.toLowerCase()) {
      throw new Error("You cannot change your own email here.");
    }
    keepOneAdmin(db, target, newRole === "ADMIN");
    const changes = Object.fromEntries(ADMIN_EDITABLE.map((k) => [k, data[k] ?? target[k]]));
    const updated = { ...target, ...changes, name: data.name.trim(), email: data.email.trim(), role: newRole, salary: toSalary(data.salary) };
    db.users = db.users.map((u) => (u.id === id ? updated : u));
    logAction(db, `Updated details of ${target.name}`);
    saveDb(db);
    return toPublic(updated);
  }
  return (await api.put(`/admin/users/${id}`, data)).data;
};

// PUT /api/admin/users/{id}/active   body: { active }
export const setUserActive = async (id, active) => {
  if (USE_MOCK) {
    await wait(200);
    const db = loadDb();
    const actor = assertRole(db, ["ADMIN"]);
    const target = db.users.find((u) => u.id === id);
    if (!target) throw new Error("User not found.");
    if (target.id === actor.id) throw new Error("You cannot deactivate your own account.");
    keepOneAdmin(db, target, active);
    db.users = db.users.map((u) => (u.id === id ? { ...u, active } : u));
    logAction(db, `${active ? "Activated" : "Deactivated"} the account of ${target.name}`);
    saveDb(db);
    return;
  }
  await api.put(`/admin/users/${id}/active`, { active });
};

// PUT /api/admin/users/{id}/password   body: { password }
export const resetPassword = async (id, password) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    assertRole(db, ["ADMIN"]);
    const target = db.users.find((u) => u.id === id);
    if (!target) throw new Error("User not found.");
    if (!password || password.length < 8) throw new Error("The password needs at least 8 characters.");
    db.users = db.users.map((u) => (u.id === id ? { ...u, password } : u));
    logAction(db, `Reset the password of ${target.name}`);
    saveDb(db);
    return;
  }
  await api.put(`/admin/users/${id}/password`, { password });
};

// POST /api/admin/users/{id}/reveal   body: { field }   (records who looked at private data)
export const revealPrivate = async (id, field) => {
  if (USE_MOCK) {
    const db = loadDb();
    assertRole(db, ["ADMIN"]);
    const target = db.users.find((u) => u.id === id);
    if (!target) return;
    logAction(db, `Viewed ${field.toLowerCase()} of ${target.name}`);
    saveDb(db);
    return;
  }
  await api.post(`/admin/users/${id}/reveal`, { field });
};

// GET /api/admin/audit
export const getAuditLog = async () => {
  if (USE_MOCK) {
    const db = loadDb();
    assertRole(db, ["ADMIN"]);
    return db.audit;
  }
  return (await api.get("/admin/audit")).data;
};

// ----- Any logged-in person: their own profile -----

// GET /api/me
export const getMyProfile = async () => {
  if (USE_MOCK) {
    await wait(200);
    const me = currentDbUser(loadDb());
    if (!me) throw new Error("Please log in again.");
    return toPublic(me);
  }
  return (await api.get("/me")).data;
};

// PUT /api/me   (name, phone, address, emergency contact only)
export const updateMyProfile = async (data) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    const me = currentDbUser(db);
    if (!me) throw new Error("Please log in again.");
    if (!data.name?.trim()) throw new Error("Enter your name.");
    const updated = {
      ...me,
      name: data.name.trim(),
      phone: data.phone ?? "",
      address: data.address ?? "",
      emergencyName: data.emergencyName ?? "",
      emergencyPhone: data.emergencyPhone ?? "",
    };
    db.users = db.users.map((u) => (u.id === me.id ? updated : u));
    saveDb(db);
    return toPublic(updated);
  }
  return (await api.put("/me", data)).data;
};

// PUT /api/me/password   body: { currentPassword, newPassword }
export const changeMyPassword = async (currentPassword, newPassword) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    const me = currentDbUser(db);
    if (!me) throw new Error("Please log in again.");
    if (me.password !== currentPassword) throw new Error("Your current password is not correct.");
    if (!newPassword || newPassword.length < 8) throw new Error("The new password needs at least 8 characters.");
    db.users = db.users.map((u) => (u.id === me.id ? { ...u, password: newPassword } : u));
    saveDb(db);
    return;
  }
  await api.put("/me/password", { currentPassword, newPassword });
};
