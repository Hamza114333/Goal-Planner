import { handleDataRequest } from './_lib/planner-api.mjs';

export async function GET(request) {
  return handleDataRequest(request, { allowLocalDiskFallback: false });
}

export async function POST(request) {
  return handleDataRequest(request, { allowLocalDiskFallback: false });
}

export async function PUT(request) {
  return handleDataRequest(request, { allowLocalDiskFallback: false });
}

export async function DELETE(request) {
  return handleDataRequest(request, { allowLocalDiskFallback: false });
}

export async function PATCH(request) {
  return handleDataRequest(request, { allowLocalDiskFallback: false });
}
