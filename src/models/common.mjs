import "server-only";
import { Schema } from "mongoose";

export const key = {
  type: String,
  required: true,
  match: /^[A-Za-z0-9_-]{1,128}$/,
};
export const name = {
  type: String,
  required: true,
  trim: true,
  maxlength: 100,
};
export const integer = (min = 0, max = Number.MAX_SAFE_INTEGER) => ({
  type: Number,
  min,
  max,
  validate: Number.isInteger,
});
export const dateOnly = {
  type: String,
  validate: (v) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    new Date(v).toISOString().slice(0, 10) === v,
};
export const files = {
  profileFileId: String,
  profileFile: Schema.Types.Mixed,
  documentFiles: { type: Schema.Types.Mixed, default: undefined },
};
export const workingDays = {
  type: [Number],
  required: true,
  validate: (v) =>
    v.length > 0 &&
    v.length <= 7 &&
    new Set(v).size === v.length &&
    v.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
};
export const timeZone = {
  type: String,
  required: true,
  validate: (v) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  },
};
export function schema(fields, scoped = true) {
  const result = new Schema(
    {
      _id: { type: String, required: true },
      recordId: key,
      id: String,
      ...(scoped && { organizationId: key }),
      createdAt: String,
      updatedAt: String,
      seed: String,
      ...fields,
    },
    {
      id: false,
      strict: "throw",
      versionKey: false,
      bufferCommands: false,
      autoIndex: false,
      autoCreate: false,
    },
  );
  if (scoped)
    result.index({ organizationId: 1, recordId: 1 }, { unique: true });
  return result;
}
