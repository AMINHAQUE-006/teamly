import { Schema } from "mongoose";
import {
  schema,
  key,
  name,
  integer,
  workingDays,
  timeZone,
} from "./common.mjs";
export const organizationSchema = schema(
  {
    product: { type: String, enum: ["Teamly"], required: true },
    name,
    primaryAdminUid: key,
    timeZone,
    workingDays,
    revision: integer(),
    logoFileId: String,
    logoFile: Schema.Types.Mixed,
  },
  false,
);
