import { USE_MOCK } from "../config";
import api from "./api";
import { assertRole, loadDb, logAction, saveDb, wait } from "./mockDb";

export const getHousekeepingTasks = async () => {
  if (!USE_MOCK) {
    return (await api.get("/admin/housekeeping/tasks")).data;
  }

  await wait(120);

  const db = loadDb();
  assertRole(db, ["ADMIN", "STAFF"]);

  return [...db.housekeepingTasks].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
};

export const updateHousekeepingTask = async (taskId, data) => {
  if (!USE_MOCK) {
    return (await api.put(`/admin/housekeeping/tasks/${taskId}`, data)).data;
  }

  await wait(120);

  const db = loadDb();
  const actor = assertRole(db, ["ADMIN", "STAFF"]);

  const task = db.housekeepingTasks.find((t) => t.id === Number(taskId));

  if (!task) {
    throw new Error("Housekeeping task not found.");
  }

  if (
    data.status &&
    !["PENDING", "IN_PROGRESS", "COMPLETED", "MAINTENANCE"].includes(
      data.status
    )
  ) {
    throw new Error("Invalid task status.");
  }

  Object.assign(task, data, {
    updatedAt: new Date().toISOString(),
    updatedBy: actor.name,
  });

  const room = db.rooms.find((r) => r.id === task.roomId);

  if (room) {
    if (task.status === "COMPLETED") {
      // COMPLETED means cleaning and inspection have both passed.
      task.completedAt = new Date().toISOString();

      const anotherOpenTask = db.housekeepingTasks.some(
        (other) =>
          other.id !== task.id &&
          other.roomId === room.id &&
          other.status !== "COMPLETED"
      );

      // Only mark the room ready when every task for that room is complete.
      if (!anotherOpenTask) {
        room.status = "AVAILABLE";
        room.available = true;
      }
    } else if (task.status === "MAINTENANCE") {
      room.status = "MAINTENANCE";
      room.available = false;
    } else if (task.status === "IN_PROGRESS" || task.status === "PENDING") {
      room.status = "CLEANING";
      room.available = false;
    }
  }

  logAction(
    db,
    `Housekeeping task #${task.id} for ${task.roomName}: ${task.status}`
  );

  saveDb(db);
  return task;
};
