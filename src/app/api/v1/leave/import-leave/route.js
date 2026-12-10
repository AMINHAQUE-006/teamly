import { validateUserToken } from "@/lib/authUtils";
import connectToDatabase from "@/lib/db";
import LeaveType from "@/models/leaveType";
import LeaveBalance from "@/models/leaveBalance";
import User from "@/models/User";
import { NextResponse } from "next/server";
import Papa from "papaparse";

const MIN_REQUIRED_ACCESS_LEVEL = 2;

// Leave codes that only apply to a specific gender.
// Key = leave code (uppercased, matches csvLeaveCodes normalization)
// Value = required gender on the User record (lowercase)
const GENDER_RESTRICTED_LEAVE_CODES = {
  MATERNITY: "female",
  PATERNITY: "male",
};

export async function POST(req) {
  try {
    // 🔐 Admin auth
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.split("Bearer ")[1];

    const user = await validateUserToken(token);

    if (!user || user.accessLevel < MIN_REQUIRED_ACCESS_LEVEL) {
      return NextResponse.json(
        { error: "Unauthorized: Manager and HR only" },
        { status: 403 },
      );
    }

    // Parse multipart form data
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (!file.name.endsWith(".csv")) {
      return NextResponse.json(
        { error: "Only .csv files are accepted" },
        { status: 400 },
      );
    }

    const csvText = await file.text();

    // 📊 Parse CSV
    const { data: rows, errors: parseErrors } = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    if (parseErrors.length > 0) {
      return NextResponse.json(
        { error: "CSV parsing failed", details: parseErrors },
        { status: 400 },
      );
    }

    if (rows.length === 0) {
      return NextResponse.json({ error: "CSV file is empty" }, { status: 400 });
    }

    await connectToDatabase();

    // Validate CSV columns against Leave collection
    const csvHeaders = Object.keys(rows[0]);

    // "employeeId" column is required, the rest should be leave codes
    if (!csvHeaders.includes("employeeId")) {
      return NextResponse.json(
        { error: "CSV must contain an 'employeeId' column" },
        { status: 400 },
      );
    }

    const csvLeaveCodes = csvHeaders
      .filter((col) => col !== "employeeId")
      .map((code) => code.trim().toUpperCase());

    if (csvLeaveCodes.length === 0) {
      return NextResponse.json(
        { error: "CSV must contain at least one leave code column" },
        { status: 400 },
      );
    }

    // Fetch all valid leave codes from DB
    const leaveTypes = await LeaveType.find({}, { code: 1, _id: 0 });
    const validLeaveCodes = new Set(leaveTypes.map((l) => l.code));

    // Check every CSV leave column exists in Leave collection
    const invalidCodes = csvLeaveCodes.filter(
      (code) => !validLeaveCodes.has(code),
    );

    if (invalidCodes.length > 0) {
      return NextResponse.json(
        {
          error: "CSV contains unrecognized leave codes",
          invalidCodes,
          validCodes: [...validLeaveCodes],
        },
        { status: 400 },
      );
    }

    // Validate all employeeIds exist in User collection
    const csvEmployeeIds = rows.map((row) => row.employeeId?.trim());
    const uniqueEmployeeIds = [...new Set(csvEmployeeIds)];

    const existingUsers = await User.find(
      { employeeId: { $in: uniqueEmployeeIds } },
      { employeeId: 1, gender: 1, _id: 0 },
    );
    const existingEmployeeIdSet = new Set(
      existingUsers.map((u) => u.employeeId),
    );
    const genderByEmployeeId = new Map(
      existingUsers.map((u) => [u.employeeId, (u.gender || "").toLowerCase()]),
    );

    const unknownEmployees = uniqueEmployeeIds.filter(
      (id) => !existingEmployeeIdSet.has(id),
    );

    if (unknownEmployees.length > 0) {
      return NextResponse.json(
        {
          error: "CSV contains unrecognized employee IDs",
          unknownEmployees,
        },
        { status: 400 },
      );
    }

    // Rows/entries skipped due to gender mismatch on a restricted leave code
    const skippedAllocations = [];

    // Build bulk upsert operations
    const YEAR = new Date().getFullYear();
    const bulkOps = [];

    for (const row of rows) {
      const employeeId = row.employeeId?.trim();
      if (!employeeId) continue;

      const normalizedRow = Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key.trim().toUpperCase(),
          value,
        ]),
      );

      const employeeGender = genderByEmployeeId.get(employeeId) || "";

      const leaves = [];

      for (const code of csvLeaveCodes) {
        const restrictedGender = GENDER_RESTRICTED_LEAVE_CODES[code];

        // Gender-restricted leave code: only allocate if gender matches
        if (restrictedGender && employeeGender !== restrictedGender) {
          const rawValue = normalizedRow[code];
          const hasValue =
            rawValue !== undefined &&
            rawValue !== "" &&
            !isNaN(parseFloat(rawValue)) &&
            parseFloat(rawValue) > 0;

          if (hasValue) {
            skippedAllocations.push({
              employeeId,
              leaveTypeCode: code,
              reason: `"${code}" not applicable for gender "${employeeGender || "unknown"}"`,
            });
          }

          continue; // skip this leave code for this employee
        }

        const allocated = parseFloat(normalizedRow[code]);

        if (isNaN(allocated) || allocated < 0) {
          throw new Error(
            `Invalid balance value "${normalizedRow[code]}" for employee "${employeeId}" under leave code "${code}"`,
          );
        }

        leaves.push({
          leaveTypeCode: code,
          allocated,
          balance: allocated,
        });
      }

      // Only upsert if the employee has at least one applicable leave entry
      if (leaves.length > 0) {
        bulkOps.push({
          updateOne: {
            filter: { employeeId, year: YEAR },
            update: {
              $set: {
                employeeId,
                year: YEAR,
                leaves,
              },
            },
            upsert: true,
          },
        });
      }
    }

    if (bulkOps.length > 0) {
      await LeaveBalance.bulkWrite(bulkOps);
    }

    return NextResponse.json({
      success: true,
      message: `Leave balances updated for ${bulkOps.length} employee(s)`,
      updatedEmployees: bulkOps.length,
      skippedAllocations,
    });
  } catch (error) {
    // Surface row-level validation errors clearly
    if (error.message?.startsWith("Invalid balance value")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("CSV leave allocation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
