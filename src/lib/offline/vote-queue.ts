"use client";

import { openDB, IDBPDatabase } from "idb";

import type { VoteSubmissionInput } from "@/server/validators/event";

const DB_NAME = "datefinder-offline";
const STORE_NAME = "vote-queue";
const DB_VERSION = 1;

interface QueueItem {
  id?: number;
  payload: VoteSubmissionInput;
  createdAt: number;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, {
            keyPath: "id",
            autoIncrement: true,
          });
        }
      },
    });
  }
  return dbPromise;
}

export async function enqueueVote(payload: VoteSubmissionInput) {
  const db = await getDb();
  await db.add(STORE_NAME, { payload, createdAt: Date.now() } as QueueItem);
}

export async function drainVoteQueue(
  handler: (payload: VoteSubmissionInput) => Promise<void>,
) {
  const db = await getDb();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  const items = await store.getAll();
  for (const item of items) {
    try {
      await handler(item.payload);
      if (item.id !== undefined) {
        await store.delete(item.id);
      }
    } catch (error) {
      // stop on first failure to retry later
      console.error("Failed to flush vote queue", error);
      if (item.id !== undefined) {
        await store.delete(item.id);
      }
    }
  }
  await tx.done;
}
