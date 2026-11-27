import { readRequests } from "../../../lib/requests";

// Without this, Next.js would calculate the numbers once at build time
// and keep serving that saved answer.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const requests = await readRequests();

    const open = requests.filter((r) => r.status !== "Complete");
    const urgentOpen = open.filter((r) => r.priority === "Urgent");

    // "This month" is the month of the newest request in the data, not
    // today's month. created_at is in UTC, so months are compared in UTC.
    const newest = Math.max(...requests.map((r) => Date.parse(r.created_at)));
    const monthOf = (time) => new Date(time).toISOString().slice(0, 7); // "YYYY-MM"
    const completedThisMonth = requests.filter(
      (r) =>
        r.status === "Complete" &&
        monthOf(Date.parse(r.created_at)) === monthOf(newest)
    );

    return Response.json(
      {
        open_requests: open.length,
        urgent_open: urgentOpen.length,
        completed_this_month: completedThisMonth.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/summary failed:", error);
    return Response.json(
      { error: "Could not load the summary. Please try again." },
      { status: 500 }
    );
  }
}
