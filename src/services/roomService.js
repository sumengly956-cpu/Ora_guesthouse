
import api from "./api";
import { USE_MOCK } from "../config";
import { assertRole, loadDb, overlaps, saveDb, wait } from "./mockDb";

// GET /api/rooms (dates are optional)
export const getRooms = async (search) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();

    return db.rooms.map((room) => {
      const dateAvailable = search
        ? !db.bookings.some(
            (b) =>
              b.roomId === room.id &&
              !["CANCELLED", "NO_SHOW"].includes(b.status) &&
              overlaps(
                b.checkIn,
                b.checkOut,
                search.checkIn,
                search.checkOut
              )
          )
        : null;

      // Physical readiness is separate from date availability.
      const ready = room.status === "AVAILABLE";

      const available = search
        ? Boolean(dateAvailable && room.status !== "MAINTENANCE")
        : ready;

      return {
        ...room,
        dateAvailable,
        ready,
        available,
      };
    });
  }

  const res = await api.get("/rooms", { params: search });
  return res.data;
};

// Admin only
export const createRoom = async (data) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    assertRole(db, ["ADMIN"]);

    const room = {
      status: "AVAILABLE",
      ...data,
      id: db.nextRoomId++,
    };

    db.rooms.push(room);
    saveDb(db);
    return room;
  }

  return (await api.post("/rooms", data)).data;
};

export const updateRoom = async (id, data) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    assertRole(db, ["ADMIN"]);

    db.rooms = db.rooms.map((r) =>
      r.id === id ? { ...data, id } : r
    );

    saveDb(db);
    return { ...data, id };
  }

  return (await api.put(`/rooms/${id}`, data)).data;
};

export const deleteRoom = async (id) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    assertRole(db, ["ADMIN"]);

    if (
      db.bookings.some(
        (b) => b.roomId === id && !["CANCELLED", "NO_SHOW"].includes(b.status)
      )
    ) {
      throw new Error("Room has active bookings");
    }

    db.rooms = db.rooms.filter((r) => r.id !== id);
    saveDb(db);
    return;
  }

  await api.delete(`/rooms/${id}`);
};
