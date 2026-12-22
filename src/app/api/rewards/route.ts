import { SANDBOX_REWARDS } from "@/lib/rewards";

export async function GET() {
  return Response.json({
    sandbox: true,
    label: "Sandbox concept",
    rewards: SANDBOX_REWARDS,
  });
}
