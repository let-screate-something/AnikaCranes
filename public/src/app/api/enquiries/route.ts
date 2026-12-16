import { getApiUrl } from "../../../data/api-url";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please submit a valid enquiry." }, { status: 400 });
  }

  try {
    const response = await fetch(`${getApiUrl()}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const result = await response.json().catch(() => ({ error: "Could not submit the enquiry." }));
    return Response.json(result, { status: response.status });
  } catch {
    return Response.json({ error: "The enquiry service is unavailable. Please try again shortly." }, { status: 503 });
  }
}
