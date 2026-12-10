import { readFile } from "node:fs/promises";
import mongoose from "mongoose";

const fixtureUrl = new URL("../seed-data/demo.json", import.meta.url);
const fixture = JSON.parse(await readFile(fixtureUrl, "utf8"));
const seedMarker = "attend-qr-demo-v1";
const shouldApply = process.argv.includes("--apply");

if (!shouldApply) {
  console.log("Dry run only. No database was changed.");
  console.log(
    `Fixture contains ${fixture.users.length} users, ${fixture.leaveTypes.length} leave types, ${fixture.leaveBalances.length} balances, and ${fixture.leaveRequests.length} leave requests.`,
  );
  console.log("Use --apply with MONGODB_URI_DEMO set to seed a demo database.");
  process.exit(0);
}

const mongoUri = process.env.MONGODB_URI_DEMO;
if (!mongoUri) {
  throw new Error("Set MONGODB_URI_DEMO to a dedicated demo database URI.");
}

const tenantId = process.env.DEMO_TENANT_ID || fixture.tenantId;
if (!/^[a-z0-9_-]+$/i.test(tenantId)) {
  throw new Error("DEMO_TENANT_ID may contain only letters, numbers, _ and -.");
}

const now = new Date();
const currentYear = now.getFullYear();

function dateAtOffset(daysFromNow) {
  const date = new Date(now);
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(0, 0, 0, 0);

  // Keep future demo leave dates in the current calendar year so the balance
  // records appear in the app's default year filter, including near year end.
  if (daysFromNow > 0 && date.getFullYear() > currentYear) {
    date.setTime(now.getTime());
    date.setHours(0, 0, 0, 0);
  }

  return date;
}

function toDate(value) {
  return value ? new Date(value) : null;
}

function buildUser(user, timestamp) {
  return {
    ...user,
    _id: `${tenantId}-${user.employeeId}`,
    joiningDate: toDate(user.joiningDate),
    dateOfBirth: toDate(user.dateOfBirth),
    createdAt: timestamp,
    updatedAt: timestamp,
    _seed: seedMarker,
  };
}

function buildLeaveRequest(request, timestamp) {
  const start = dateAtOffset(request.daysFromNow);
  const end = new Date(start);
  end.setDate(end.getDate() + request.durationDays - 1);
  const resolvedAt = request.approvedDaysFromNow ?? request.rejectedDaysFromNow;
  const createdAt = dateAtOffset(request.createdDaysFromNow ?? -1);

  const doc = {
    _id: new mongoose.Types.ObjectId(request.objectId),
    employeeId: request.employeeId,
    leaveTypeCode: request.leaveTypeCode,
    reason: request.reason || "",
    leaveStartDate: start,
    leaveEndDate: end,
    type: request.type,
    status: request.status,
    author: request.employeeId,
    approvedBy: request.approvedBy || null,
    approvedOn: request.approvedDaysFromNow == null
      ? null
      : dateAtOffset(request.approvedDaysFromNow),
    rejectedBy: request.rejectedBy || null,
    rejectedOn: request.rejectedDaysFromNow == null
      ? null
      : dateAtOffset(request.rejectedDaysFromNow),
    remarks: request.remarks || null,
    createdAt,
    updatedAt: resolvedAt == null ? createdAt : dateAtOffset(resolvedAt),
    _seed: seedMarker,
  };

  return doc;
}

const timestamp = new Date();
const users = fixture.users.map((user) => buildUser(user, timestamp));
const leaveBalances = fixture.leaveBalances.map((balance) => ({
  ...balance,
  year: currentYear,
  createdAt: timestamp,
  updatedAt: timestamp,
  _seed: seedMarker,
}));
const leaveRequests = fixture.leaveRequests.map((request, index) =>
  buildLeaveRequest(
    { ...request, objectId: `66a00000000000000000000${index + 1}` },
    timestamp,
  ),
);

async function ensureNoUserCollisions(collection) {
  for (const user of users) {
    const existingByUid = await collection.findOne({ _id: user._id });
    if (existingByUid && existingByUid._seed !== seedMarker) {
      throw new Error(`Refusing to overwrite non-demo user ${user._id}.`);
    }

    const existingByEmployeeId = await collection.findOne({
      employeeId: user.employeeId,
    });
    if (
      existingByEmployeeId &&
      existingByEmployeeId._id !== user._id
    ) {
      throw new Error(
        `Employee ID ${user.employeeId} already belongs to another record.`,
      );
    }

    for (const field of ["email", "phoneNumber"]) {
      const existing = await collection.findOne({ [field]: user[field] });
      if (existing && existing._id !== user._id) {
        throw new Error(`${field} ${user[field]} is already in use.`);
      }
    }
  }
}

async function ensureSeedOwned(collection, filter, description) {
  const existing = await collection.findOne(filter);
  if (existing && existing._seed !== seedMarker) {
    throw new Error(`Refusing to overwrite non-demo ${description}.`);
  }
}

try {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });

  const database = mongoose.connection.db;
  if (!/(demo|local|test)/i.test(database.databaseName)) {
    throw new Error(
      `Refusing to seed database "${database.databaseName}". Its name must include demo, local, or test.`,
    );
  }

  const usersCollection = database.collection("users");
  await ensureNoUserCollisions(usersCollection);

  const leaveTypesCollection = database.collection("leavetypes");
  const leaveBalancesCollection = database.collection("leavebalances");
  const leavesCollection = database.collection("leaves");

  for (const leaveType of fixture.leaveTypes) {
    await ensureSeedOwned(
      leaveTypesCollection,
      { code: leaveType.code },
      `leave type ${leaveType.code}`,
    );
  }
  for (const balance of leaveBalances) {
    await ensureSeedOwned(
      leaveBalancesCollection,
      { employeeId: balance.employeeId, year: currentYear },
      `leave balance for ${balance.employeeId}`,
    );
  }
  for (const request of leaveRequests) {
    await ensureSeedOwned(leavesCollection, { _id: request._id }, "leave request");
  }

  const seededUsers = users.map(({ _id, createdAt, ...user }) => ({
    updateOne: {
      filter: { _id },
      update: {
        $set: user,
        $setOnInsert: { createdAt },
      },
      upsert: true,
    },
  }));

  await usersCollection.bulkWrite(seededUsers);

  await leaveTypesCollection.bulkWrite(
    fixture.leaveTypes.map((leaveType) => ({
      updateOne: {
        filter: { code: leaveType.code },
        update: {
          $set: { ...leaveType, updatedAt: timestamp, _seed: seedMarker },
          $setOnInsert: { createdAt: timestamp },
        },
        upsert: true,
      },
    })),
  );

  await leaveBalancesCollection.bulkWrite(
    leaveBalances.map(({ createdAt, ...balance }) => ({
      updateOne: {
        filter: { employeeId: balance.employeeId, year: currentYear },
        update: {
          $set: balance,
          $setOnInsert: { createdAt },
        },
        upsert: true,
      },
    })),
  );

  await leavesCollection.bulkWrite(
    leaveRequests.map((request) => {
      const { _id, createdAt, ...fields } = request;
      return {
        updateOne: {
          filter: { _id },
          update: {
            $set: fields,
            $setOnInsert: { createdAt },
          },
          upsert: true,
        },
      };
    }),
  );

  console.log(
    `Seeded ${users.length} users, ${fixture.leaveTypes.length} leave types, ${leaveBalances.length} balances, and ${leaveRequests.length} leave requests into ${database.databaseName}.`,
  );
  console.log(`Tenant: ${tenantId}; balance year: ${currentYear}.`);
  console.log("No Firebase Authentication accounts were created.");
} finally {
  await mongoose.disconnect();
}
