import "server-only";
import { randomUUID } from "node:crypto";
import { storageBucket } from "@/firebase/server";
import { assert } from "@/lib/domain.mjs";
import { get, id, now, requireAdmin } from "@/lib/api/server";

export const MAX_FILE_SIZE = 5 * 1024 * 1024;
function authorize(actor, file) {
  assert(
    file.organizationId === actor.organizationId,
    403,
    "FORBIDDEN",
    "Organization mismatch.",
  );
  assert(
    actor.role === "admin" ||
      file.ownerId === actor.uid ||
      file.purpose === "branding",
    403,
    "FORBIDDEN",
    "You do not have access to this file.",
  );
}
function validateBytes(bytes, type) {
  const match =
    type === "image/png"
      ? bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : type === "image/jpeg"
        ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
        : type === "image/webp"
          ? bytes.toString("ascii", 0, 4) === "RIFF" &&
            bytes.toString("ascii", 8, 12) === "WEBP"
          : type === "application/pdf"
            ? bytes.toString("ascii", 0, 5) === "%PDF-"
            : false;
  assert(
    match,
    400,
    "INVALID_FILE",
    "Only PNG, JPEG, WebP and PDF files matching their content type are accepted.",
  );
}
export async function uploadFile(actor, form) {
  const file = form.get("file"),
    purpose = form.get("purpose");
  assert(
    file &&
      typeof file.arrayBuffer === "function" &&
      file.size > 0 &&
      file.size <= MAX_FILE_SIZE,
    400,
    "INVALID_FILE",
    "Choose a file up to 5 MiB.",
  );
  assert(
    ["profile", "documents", "attachments", "branding"].includes(purpose),
    400,
    "INVALID_FILE",
    "Unknown file purpose.",
  );
  let ownerId = actor.uid,
    path;
  const fileId = randomUUID();
  if (purpose === "branding") {
    requireAdmin(actor);
    path = `branding/${fileId}`;
  } else if (purpose === "attachments") {
    const request = await get(
      actor.org.collection("leaveRequests"),
      id(form.get("requestId")),
    );
    assert(
      request.employeeId === actor.uid || actor.role === "admin",
      403,
      "FORBIDDEN",
      "Request belongs to another employee.",
    );
    ownerId = request.employeeId;
    path = `leave-requests/${request.id}/attachments/${fileId}`;
  } else {
    ownerId = form.get("employeeId") || actor.uid;
    id(ownerId);
    assert(
      ownerId === actor.uid || actor.role === "admin",
      403,
      "FORBIDDEN",
      "Employee belongs to another account.",
    );
    await get(actor.org.collection("employees"), ownerId);
    path = `employees/${ownerId}/${purpose}/${fileId}`;
  }
  assert(
    !["profile", "branding"].includes(purpose) ||
      file.type.startsWith("image/"),
    400,
    "INVALID_FILE",
    "Choose an image for profile or branding.",
  );
  const bytes = Buffer.from(await file.arrayBuffer());
  validateBytes(bytes, file.type);
  const objectPath = `organizations/${actor.organizationId}/${path}`;
  const metadata = {
    organizationId: actor.organizationId,
    ownerId,
    purpose,
    objectPath,
    name: file.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 120),
    contentType: file.type,
    size: bytes.length,
    createdAt: now(),
  };
  const object = storageBucket().file(objectPath);
  await object.save(bytes, {
    resumable: false,
    metadata: { contentType: file.type, cacheControl: "private, no-store" },
    preconditionOpts: { ifGenerationMatch: 0 },
  });
  try {
    await actor.org.collection("files").doc(fileId).create(metadata);
  } catch (error) {
    await object.delete({ ignoreNotFound: true });
    throw error;
  }
  if (purpose === "branding") await actor.org.update({ logoFileId: fileId });
  if (purpose === "profile")
    await actor.org
      .collection("employees")
      .doc(ownerId)
      .update({ profileFileId: fileId });
  return { ...metadata, id: fileId, url: `/api/v1/files/${fileId}` };
}
export async function readFile(actor, fileId, metadataOnly = false) {
  const metadata = await get(actor.org.collection("files"), fileId);
  authorize(actor, metadata);
  if (metadataOnly) return metadata;
  const [bytes] = await storageBucket().file(metadata.objectPath).download();
  return new Response(bytes, {
    headers: {
      "Content-Type": metadata.contentType,
      "Content-Length": String(bytes.length),
      "Content-Disposition": `attachment; filename="${metadata.name}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
export async function deleteFile(actor, fileId) {
  const metadata = await get(actor.org.collection("files"), fileId);
  authorize(actor, metadata);
  if (metadata.purpose === "branding") requireAdmin(actor);
  await storageBucket()
    .file(metadata.objectPath)
    .delete({ ignoreNotFound: true });
  await actor.db.runTransaction(async (tx) => {
    const parent =
      metadata.purpose === "branding"
        ? actor.org
        : metadata.purpose === "profile"
          ? actor.org.collection("employees").doc(metadata.ownerId)
          : null;
    const snap = parent ? await tx.get(parent) : null;
    const field =
      metadata.purpose === "branding" ? "logoFileId" : "profileFileId";
    if (snap?.data()?.[field] === fileId) tx.update(parent, { [field]: null });
    tx.delete(actor.org.collection("files").doc(id(fileId)));
  });
  return { id: fileId, deleted: true };
}
