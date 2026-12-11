import { z } from "zod";
import { DOMAIN_OPERATIONS, INTELLIGENCE } from "../constants.mjs";
const reference = z
  .string()
  .regex(/^(EMP|DEPT|TYPE)_[a-f0-9]{12}$/)
  .nullable();
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();
// All fields are explicit: no executable expressions, arbitrary fields, operators or pipelines.
export const queryShape = z
  .object({
    domain: z.enum([
      "employees",
      "leaves",
      "departments",
      "holidays",
      "availability",
      "balances",
      "unsupported",
    ]),
    operation: z.enum([
      "list",
      "count",
      "summary",
      "compare",
      "on_leave",
      "conflicts",
      "clarify",
    ]),
    filters: z
      .object({
        status: z
          .enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED"])
          .nullable(),
        active: z.boolean().nullable(),
        employeeRef: reference,
        departmentRefs: z.array(reference.unwrap()).max(3),
        leaveTypeRef: reference,
        category: z.enum(["public", "company", "optional"]).nullable(),
        scope: z.enum(["review", "mine"]),
        dateRange: z.enum([
          "ALL",
          "TODAY",
          "TOMORROW",
          "THIS_WEEK",
          "NEXT_WEEK",
          "THIS_MONTH",
          "LAST_MONTH",
          "NEXT_MONTH",
          "THIS_YEAR",
          "UPCOMING",
          "CUSTOM",
        ]),
        from: date,
        to: date,
        year: z.number().int().min(2000).max(2200).nullable(),
      })
      .strict(),
    limit: z.number().int().min(1).max(INTELLIGENCE.maxPageSize),
  })
  .strict();
export const querySchema = queryShape.superRefine((plan, ctx) => {
  if (!DOMAIN_OPERATIONS[plan.domain].includes(plan.operation))
    ctx.addIssue({ code: "custom", message: "Unsupported domain operation." });
  if (
    plan.filters.dateRange === "CUSTOM" &&
    (!plan.filters.from || !plan.filters.to)
  )
    ctx.addIssue({
      code: "custom",
      message: "A custom range needs both dates.",
    });
  if (
    plan.filters.dateRange !== "CUSTOM" &&
    (plan.filters.from || plan.filters.to)
  )
    ctx.addIssue({ code: "custom", message: "Dates require a custom range." });
  if (
    plan.domain === "leaves" &&
    plan.operation === "on_leave" &&
    plan.filters.status &&
    plan.filters.status !== "APPROVED"
  )
    ctx.addIssue({
      code: "custom",
      message: "On-leave queries require approved leave.",
    });
});
export const queryJsonSchema = z.toJSONSchema(queryShape, {
  target: "draft-7",
});
