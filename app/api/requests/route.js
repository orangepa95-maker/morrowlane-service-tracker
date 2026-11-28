import { addRequest, readRequests } from "../../../lib/requests";

const LOCATIONS = ["Minneapolis", "Chicago", "Denver", "Austin"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
const MAX_DESCRIPTION_LENGTH = 500;

const FIELD_LABELS = {
  requester_name: "Requester name",
  location: "Location",
  description: "Description",
  priority: "Priority",
};

// Returns the trimmed fields, or an error message naming the field to fix.
function validate(body) {
  const fields = {};

  for (const [name, label] of Object.entries(FIELD_LABELS)) {
    const value = body?.[name];
    if (typeof value !== "string" || value.trim() === "") {
      return { error: `${label} is required.` };
    }
    fields[name] = value.trim();
  }

  if (!LOCATIONS.includes(fields.location)) {
    return { error: "Location must be Minneapolis, Chicago, Denver, or Austin." };
  }
  if (!PRIORITIES.includes(fields.priority)) {
    return { error: "Priority must be Low, Medium, High, or Urgent." };
  }
  if (fields.description.length > MAX_DESCRIPTION_LENGTH) {
    return {
      error: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`,
    };
  }

  return { fields };
}

export async function POST(request) {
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

    const { fields, error } = validate(body);
    if (error) {
      return Response.json({ error }, { status: 400 });
    }

    // The server sets the date and status, whatever the body says.
    const saved = await addRequest({
      created_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      ...fields,
      status: "New",
    });
    return Response.json({ request: saved }, { status: 201 });
  } catch (error) {
    console.error("POST /api/requests failed:", error);
    return Response.json(
      { error: "Could not save your request. Please try again." },
      { status: 500 }
    );
  }
}

// Query the database on every call, never once at build time.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const requests = await readRequests();
    return Response.json({ requests }, { status: 200 });
  } catch (error) {
    console.error("GET /api/requests failed:", error);
    return Response.json(
      { error: "Could not load requests. Please try again." },
      { status: 500 }
    );
  }
}
