import { readRequests } from "../../../lib/requests";

// Query the database on every download, never once at build time.
export const dynamic = "force-dynamic";

const COLUMNS = [
  "id",
  "created_at",
  "requester_name",
  "location",
  "description",
  "priority",
  "status",
];

// Wraps a value in double quotes if it contains a comma, quote or line break,
// so it is read back as a single value.
function toCsvValue(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET() {
  try {
    const requests = await readRequests();

    const rows = requests.map((request) =>
      COLUMNS.map((column) => toCsvValue(request[column])).join(",")
    );
    const csv = [COLUMNS.join(","), ...rows].join("\r\n") + "\r\n";

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="morrowlane-requests.csv"',
      },
    });
  } catch (error) {
    console.error("GET /api/export failed:", error);
    return Response.json(
      { error: "Could not export requests. Please try again." },
      { status: 500 }
    );
  }
}
