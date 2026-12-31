import { handleHealthRequest } from './_lib/planner-api.mjs';

export async function GET(request) {
  return handleHealthRequest(request, { allowLocalDiskFallback: false });
}

export async function HEAD(request) {
  return handleHealthRequest(request, { allowLocalDiskFallback: false });
}

export async function POST(request) {
  return handleHealthRequest(request, { allowLocalDiskFallback: false });
}
