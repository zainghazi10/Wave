/* eslint-disable @typescript-eslint/no-explicit-any */
import fs from "fs";
import path from "path";

type MessageRecord = {
  id: string;
  chatId: string;
  role: "user" | "assistant" | "system";
  parts: any[];
  createdAt: string;
  updatedAt: string;
};

type ChatRecord = {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

type JsonDbShape = {
  chats: ChatRecord[];
  messages: MessageRecord[];
  notes?: NoteRecord[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "chats.json");

function ensureDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: JsonDbShape = { chats: [], messages: [], notes: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
  }
}

function readDb(): JsonDbShape {
  ensureDbFile();
  const raw = fs.readFileSync(DB_FILE, "utf8");
  try {
    const parsed = JSON.parse(raw) as JsonDbShape;
    if (!parsed.chats || !parsed.messages) {
      return { chats: parsed.chats || [], messages: parsed.messages || [], notes: parsed.notes || [] };
    }
    // ensure notes array exists
    if (!Array.isArray(parsed.notes)) parsed.notes = [];
    return parsed;
  } catch {
    return { chats: [], messages: [], notes: [] };
  }
}

function writeDb(db: JsonDbShape): void {
  ensureDbFile();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

export function getChatsByUser(userId: string): ChatRecord[] {
  const db = readDb();
  return db.chats
    .filter((c) => c.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getChatWithMessages(chatId: string, userId: string): { chat: ChatRecord | null; messages: MessageRecord[] } {
  const db = readDb();
  const chat = db.chats.find((c) => c.id === chatId && c.userId === userId) || null;
  const messages = db.messages
    .filter((m) => m.chatId === chatId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  return { chat, messages };
}

export function upsertChat(chat: { id: string; userId: string; title: string }): ChatRecord {
  const db = readDb();
  const now = new Date().toISOString();
  const existingIndex = db.chats.findIndex((c) => c.id === chat.id);
  if (existingIndex >= 0) {
    const existing = db.chats[existingIndex];
    const updated: ChatRecord = { ...existing, title: chat.title ?? existing.title, updatedAt: now };
    db.chats[existingIndex] = updated;
    writeDb(db);
    return updated;
  }
  const created: ChatRecord = {
    id: chat.id,
    userId: chat.userId,
    title: chat.title,
    createdAt: now,
    updatedAt: now,
  };
  db.chats.push(created);
  writeDb(db);
  return created;
}

export function appendMessage(message: { id: string; chatId: string; role: MessageRecord["role"]; parts: any[] }): MessageRecord {
  const db = readDb();
  const now = new Date().toISOString();
  const record: MessageRecord = {
    id: message.id,
    chatId: message.chatId,
    role: message.role,
    parts: message.parts,
    createdAt: now,
    updatedAt: now,
  };
  db.messages.push(record);
  writeDb(db);
  return record;
}

export function appendManyMessages(messages: Array<{ id: string; chatId: string; role: MessageRecord["role"]; parts: any[] }>): void {
  const db = readDb();
  const now = new Date().toISOString();
  const toAdd: MessageRecord[] = messages.map((m) => ({
    id: m.id,
    chatId: m.chatId,
    role: m.role,
    parts: m.parts,
    createdAt: now,
    updatedAt: now,
  }));
  // skip duplicates by id
  const existingIds = new Set(db.messages.map((m) => m.id));
  toAdd.forEach((m) => {
    if (!existingIds.has(m.id)) {
      db.messages.push(m);
    }
  });
  writeDb(db);
}

// Notes
type NoteRecord = {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export function createNoteJson(note: { id: string; userId: string; title: string; content: string }): NoteRecord {
  const db = readDb();
  const now = new Date().toISOString();
  const record: NoteRecord = { ...note, createdAt: now, updatedAt: now };
  db.notes = db.notes || [];
  db.notes.push(record);
  writeDb(db);
  return record;
}

export function updateNoteJson(id: string, userId: string, data: Partial<Pick<NoteRecord, "title" | "content">>): NoteRecord | null {
  const db = readDb();
  const idx = (db.notes || []).findIndex((n) => n.id === id && n.userId === userId);
  if (idx < 0) return null;
  const existing = (db.notes as NoteRecord[])[idx];
  const updated: NoteRecord = {
    ...existing,
    ...data,
    updatedAt: new Date().toISOString(),
  };
  (db.notes as NoteRecord[])[idx] = updated;
  writeDb(db);
  return updated;
}

export function deleteNoteJson(id: string, userId: string): boolean {
  const db = readDb();
  const before = (db.notes || []).length;
  db.notes = (db.notes || []).filter((n) => !(n.id === id && n.userId === userId));
  writeDb(db);
  return (db.notes || []).length < before;
}

export function listNotesJson(userId: string, skip = 0, take = 20): { notes: NoteRecord[]; total: number } {
  const db = readDb();
  const all = (db.notes || []).filter((n) => n.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const total = all.length;
  const notes = all.slice(skip, skip + take);
  return { notes, total };
}

export function getNoteJson(id: string, userId: string): NoteRecord | null {
  const db = readDb();
  return (db.notes || []).find((n) => n.id === id && n.userId === userId) || null;
}


