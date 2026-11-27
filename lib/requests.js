import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";

const CSV_PATH = path.join(process.cwd(), "data", "seed-requests.csv");

// Splits CSV text into rows of values. Commas and line breaks inside
// double quotes are part of the value, and "" means a literal quote.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        value += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(value);
      value = "";
    } else if (char === "\n") {
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else if (char !== "\r") {
      value += char;
    }
  }

  if (inQuotes) {
    throw new Error("CSV has a quoted value that is never closed.");
  }

  // The last line may not end with a line break.
  if (value !== "" || row.length > 0) {
    row.push(value);
    rows.push(row);
  }

  // Ignore blank lines.
  return rows.filter((cells) => cells.length > 1 || cells[0] !== "");
}

// Wraps a value in double quotes if it contains a comma, quote or line break,
// so it is read back as a single value.
export function toCsvValue(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// Saves run one at a time, so two at once can't end up with the same id.
let lastSave = Promise.resolve();

// Adds the request as a new last row and returns it with its id.
export function addRequest(fields) {
  const save = lastSave.then(() => appendRow(fields));
  lastSave = save.catch(() => {}); // A failed save must not block later ones.
  return save;
}

async function appendRow(fields) {
  const text = await readFile(CSV_PATH, "utf8");
  const [header] = parseCsv(text);
  const id = parseRequests(text).length + 1;

  // Match the file's line endings, and don't join onto an unfinished last line.
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const separator = text.endsWith("\n") ? "" : newline;
  const line = header.map((column) => toCsvValue(fields[column])).join(",");

  await appendFile(CSV_PATH, separator + line + newline, "utf8");
  return { id, ...fields };
}

export async function readRequests() {
  return parseRequests(await readFile(CSV_PATH, "utf8"));
}

function parseRequests(text) {
  const [header, ...rows] = parseCsv(text);

  return rows.map((cells, index) => {
    if (cells.length !== header.length) {
      throw new Error(`CSV data row ${index + 1} has the wrong number of values.`);
    }

    // The id is the row's position in the file: the first data row is 1.
    const request = { id: index + 1 };
    header.forEach((column, i) => {
      request[column] = cells[i];
    });
    return request;
  });
}
