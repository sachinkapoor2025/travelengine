export async function GET() {
  return Response.json({
    ok: true,
    service: "travls-travelengine",
    runtime: "serverless",
    inventory: "sandbox",
  });
}
