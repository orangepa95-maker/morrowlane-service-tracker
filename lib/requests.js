// Server-only: this file uses the Supabase secret key, so only API routes may
// import it. Never import it into app/page.js or any other browser code.
import { createClient } from "@supabase/supabase-js";

const TABLE = "requests";
const COLUMNS =
  "id,created_at,requester_name,location,description,priority,status";
const PAGE_SIZE = 1000;

let client;

// Created on first use, so the project can still build without the variables.
function getClient() {
  if (!client) {
    const url = process.env.SUPABASE_URL?.trim();
    const key = process.env.SUPABASE_SECRET_KEY?.trim();
    if (!url || !key) {
      throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must both be set.");
    }
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

// The database writes dates like 2026-08-27T15:40:00+00:00. The API contract
// uses 2026-08-27T15:40:00Z.
function toRequest(row) {
  const createdAt = new Date(row.created_at)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");
  return { ...row, created_at: createdAt };
}

// Returns every request, newest first.
export async function readRequests() {
  const rows = [];

  // Supabase limits how many rows one query returns, so keep asking for the
  // next batch until there are none left.
  while (true) {
    const { data, error } = await getClient()
      .from(TABLE)
      .select(COLUMNS)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(rows.length, rows.length + PAGE_SIZE - 1);

    if (error) {
      throw new Error(`Supabase read failed: ${error.message}`);
    }
    if (data.length === 0) {
      return rows.map(toRequest);
    }
    rows.push(...data);
  }
}

// Changes one request's status and nothing else. Returns the updated request,
// or null if no request has that id.
export async function updateStatus(id, status) {
  const { data, error } = await getClient()
    .from(TABLE)
    .update({ status })
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();

  if (error) {
    throw new Error(`Supabase update failed: ${error.message}`);
  }
  return data ? toRequest(data) : null;
}

// Saves a new request and returns it with the id the database assigned.
export async function addRequest(fields) {
  const { data, error } = await getClient()
    .from(TABLE)
    .insert(fields)
    .select(COLUMNS)
    .single();

  if (error) {
    throw new Error(`Supabase insert failed: ${error.message}`);
  }
  return toRequest(data);
}
