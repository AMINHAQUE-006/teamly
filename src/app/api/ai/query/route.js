import { createQueryHandler } from "@/features/intelligence/services/route-handler";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;
export const POST = createQueryHandler();
