import { handleWidgetRequest } from './_lib/planner-api.mjs';

export async function GET(request) {
  return handleWidgetRequest(request, { allowLocalDiskFallback: false });
}

export async function HEAD(request) {
  return handleWidgetRequest(request, { allowLocalDiskFallback: false });
}
