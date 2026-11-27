import { readRequests, toCsvValue } from "../../../lib/requests";

const COLUMNS = [
  "id",
  "created_at",
  "requester_name",
  "location",
  "description",
  "priority",
  "status",
];

export async function GET() {
  try {
    const requests = await readRequests();
    requests.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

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
