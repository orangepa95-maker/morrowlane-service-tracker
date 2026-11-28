import { updateStatus } from "../../../../lib/requests";

const STATUSES = ["New", "In Progress", "Complete"];

function notFound() {
  return Response.json({ error: "That request was not found." }, { status: 404 });
}

export async function PATCH(request, { params }) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: "The request body must be valid JSON." },
        { status: 400 }
      );
    }

    // Only the status is read, so any other fields in the body are ignored.
    const status = body?.status;
    if (!STATUSES.includes(status)) {
      return Response.json(
        { error: "Status must be New, In Progress, or Complete." },
        { status: 400 }
      );
    }

    // Ids are positive whole numbers. Anything else can't match a request.
    const { id } = await params;
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
      return notFound();
    }

    const updated = await updateStatus(Number(id), status);
    if (!updated) {
      return notFound();
    }
    return Response.json({ request: updated }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/requests/[id] failed:", error);
    return Response.json(
      { error: "Could not update that status. Please try again." },
      { status: 500 }
    );
  }
}
