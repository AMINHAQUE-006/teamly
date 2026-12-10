import { validateUserToken } from "@/lib/authUtils";
import connectToDatabase from "@/lib/db";
import { notifyLeaveApplication } from "@/lib/notifications/notifyLeaveApplication";
import LeaveType from "@/models/leaveType";
import Leave from "@/models/leave";
import LeaveBalance from "@/models/leaveBalance";
import User from "@/models/User";
import { getEmployeeIdByUid } from "@/utils/getEmployeeIdByUid";

const EMPLOYEE = 1;
const MANAGER = 2;

const leaveResolver = {
  Query: {
    getAllLeaveRequests: async (_, args, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user || user.accessLevel < MANAGER) {
        throw new Error("Unauthorized");
      }

      await connectToDatabase(user.tenantId);

      const query = {};
      if (args.status) query.status = args.status;
      if (args.employeeId) query.employeeId = args.employeeId;
      if (args.leaveTypeCode) query.leaveTypeCode = args.leaveTypeCode;

      return Leave.find(query).sort({ createdAt: -1 });
    },

    getMyLeaveRequests: async (_, { status }, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user) throw new Error("Unauthorized");

      const employeeId = getEmployeeIdByUid(user.uid);

      await connectToDatabase(user.tenantId);

      const query = { employeeId: employeeId };
      if (status) query.status = status;

      const leaves = await Leave.aggregate([
        { $match: query },
        {
          $lookup: {
            from: "users",
            let: { approvedBy: "$approvedBy" },
            pipeline: [
              { $match: { $expr: { $eq: ["$employeeId", "$$approvedBy"] } } },
              {
                $project: {
                  _id: 0,
                  fullName: {
                    $trim: {
                      input: {
                        $concat: [
                          "$firstName",
                          " ",
                          { $ifNull: ["$middleName", ""] },
                          " ",
                          "$lastName",
                        ],
                      },
                    },
                  },
                },
              },
            ],
            as: "approvedBy",
          },
        },
        {
          $lookup: {
            from: "users",
            let: { rejectedBy: "$rejectedBy" },
            pipeline: [
              { $match: { $expr: { $eq: ["$employeeId", "$$rejectedBy"] } } },
              {
                $project: {
                  _id: 0,
                  fullName: {
                    $trim: {
                      input: {
                        $concat: [
                          "$firstName",
                          " ",
                          { $ifNull: ["$middleName", ""] },
                          " ",
                          "$lastName",
                        ],
                      },
                    },
                  },
                },
              },
            ],
            as: "rejectedBy",
          },
        },
        {
          $addFields: {
            approvedBy: {
              $ifNull: [{ $arrayElemAt: ["$approvedBy.fullName", 0] }, null],
            },
            rejectedBy: {
              $ifNull: [{ $arrayElemAt: ["$rejectedBy.fullName", 0] }, null],
            },
          },
        },
        { $sort: { createdAt: -1 } },
      ]);
      return leaves;
    },

    getLeaveBalance: async (_, { employeeId, year }, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user) throw new Error("Unauthorized");

      const targetEmployee =
        employeeId && user.accessLevel >= MANAGER
          ? employeeId
          : getEmployeeIdByUid(user.uid);

      await connectToDatabase(user.tenantId);

      return LeaveBalance.findOne({
        employeeId: targetEmployee,
        year,
      });
    },

    getLeaveTypes: async (_, __, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user) throw new Error("Unauthorized");

      await connectToDatabase(user.tenantId);

      return LeaveType.find({});
    },

    getAllEmployeesLeaveBalance: async (
      _,
      { year, searchTerm, page = 1, limit = 10 },
      context,
    ) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user || user.accessLevel < MANAGER) {
        throw new Error("Unauthorized");
      }

      await connectToDatabase(user.tenantId);

      const skip = (page - 1) * limit;

      const pipeline = [
        { $match: { year } },

        // Join users
        {
          $lookup: {
            from: "users",
            localField: "employeeId",
            foreignField: "employeeId",
            as: "userInfo",
          },
        },
        { $unwind: { path: "$userInfo", preserveNullAndEmptyArrays: true } },

        {
          $addFields: {
            fullName: {
              $trim: {
                input: {
                  $concat: [
                    { $ifNull: ["$userInfo.firstName", ""] },
                    " ",
                    { $ifNull: ["$userInfo.middleName", ""] },
                    " ",
                    { $ifNull: ["$userInfo.lastName", ""] },
                  ],
                },
              },
            },
            role: { $ifNull: ["$userInfo.designation", "N/A"] },
          },
        },
      ];

      if (searchTerm) {
        pipeline.push({
          $match: {
            $or: [
              { fullName: { $regex: searchTerm, $options: "i" } },
              { employeeId: { $regex: searchTerm, $options: "i" } },
            ],
          },
        });
      }

      // Unwind leaves
      pipeline.push({
        $unwind: {
          path: "$leaves",
          preserveNullAndEmptyArrays: true,
        },
      });

      // Lookup Leave collection
      pipeline.push({
        $lookup: {
          from: "leaves",
          localField: "leaves.leaveTypeCode",
          foreignField: "code",
          as: "leaveTypeInfo",
        },
      });

      pipeline.push({
        $unwind: {
          path: "$leaveTypeInfo",
          preserveNullAndEmptyArrays: true,
        },
      });

      // Calculate taken
      pipeline.push({
        $addFields: {
          "leaves.code": "$leaveTypeInfo.code",
          "leaves.taken": {
            $subtract: [
              { $ifNull: ["$leaves.allocated", 0] },
              { $ifNull: ["$leaves.balance", 0] },
            ],
          },
        },
      });

      // Group back per employee
      pipeline.push({
        $group: {
          _id: "$_id",
          employeeId: { $first: "$employeeId" },
          name: { $first: "$fullName" },
          role: { $first: "$role" },
          leaves: {
            $push: {
              code: "$leaves.code",
              allocated: "$leaves.allocated",
              balance: "$leaves.balance",
              taken: "$leaves.taken",
            },
          },
          totalTaken: { $sum: "$leaves.taken" },
        },
      });

      //  PAGINATION USING FACET
      pipeline.push({
        $facet: {
          data: [
            { $sort: { name: 1 } }, // optional sorting
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                _id: 0,
                employeeId: 1,
                name: 1,
                role: 1,
                leaves: 1,
                totalTaken: 1,
              },
            },
          ],
          totalCount: [{ $count: "count" }],
        },
      });

      const result = await LeaveBalance.aggregate(pipeline);

      const data = result[0]?.data || [];
      const totalCount = result[0]?.totalCount[0]?.count || 0;
      const totalPages = Math.ceil(totalCount / limit);

      return {
        data,
        totalCount,
        totalPages,
        currentPage: page,
      };
    },

    getLeaveBalanceStats: async (_, { year }, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user || user.accessLevel < MANAGER) {
        throw new Error("Unauthorized");
      }

      await connectToDatabase(user.tenantId);

      const stats = await LeaveBalance.aggregate([
        { $match: { year } },

        // Unwind leaves
        { $unwind: "$leaves" },

        // Calculate taken safely
        {
          $addFields: {
            taken: {
              $subtract: [
                { $ifNull: ["$leaves.allocated", 0] },
                { $ifNull: ["$leaves.balance", 0] },
              ],
            },
          },
        },

        // Group by leaveTypeCode
        {
          $group: {
            _id: "$leaves.leaveTypeCode",
            totalTaken: { $sum: "$taken" },
            uniqueEmployees: { $addToSet: "$employeeId" },
          },
        },

        // Regroup everything into single document
        {
          $group: {
            _id: null,
            leaveTypes: {
              $push: {
                code: "$_id",
                totalTaken: "$totalTaken",
              },
            },
            allEmployees: { $push: "$uniqueEmployees" },
          },
        },

        // Final projection
        {
          $project: {
            _id: 0,

            totalEmployees: {
              $size: {
                $reduce: {
                  input: "$allEmployees",
                  initialValue: [],
                  in: { $setUnion: ["$$value", "$$this"] },
                },
              },
            },

            totalSL: {
              $let: {
                vars: {
                  data: {
                    $arrayElemAt: [
                      {
                        $filter: {
                          input: "$leaveTypes",
                          cond: { $eq: ["$$this.code", "sl"] },
                        },
                      },
                      0,
                    ],
                  },
                },
                in: { $ifNull: ["$$data.totalTaken", 0] },
              },
            },

            totalPL: {
              $let: {
                vars: {
                  data: {
                    $arrayElemAt: [
                      {
                        $filter: {
                          input: "$leaveTypes",
                          cond: { $eq: ["$$this.code", "pl"] },
                        },
                      },
                      0,
                    ],
                  },
                },
                in: { $ifNull: ["$$data.totalTaken", 0] },
              },
            },

            totalLWP: {
              $let: {
                vars: {
                  data: {
                    $arrayElemAt: [
                      {
                        $filter: {
                          input: "$leaveTypes",
                          cond: { $eq: ["$$this.code", "lwp"] },
                        },
                      },
                      0,
                    ],
                  },
                },
                in: { $ifNull: ["$$data.totalTaken", 0] },
              },
            },
          },
        },
      ]);

      return (
        stats[0] || {
          totalEmployees: 0,
          totalSL: 0,
          totalPL: 0,
          totalLWP: 0,
        }
      );
    },
  },

  Mutation: {
    createLeave: async (_, args, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user || user.accessLevel < MANAGER) {
        throw new Error("Unauthorized");
      }

      await connectToDatabase(user.tenantId);

      const leaveCode = args.code.toUpperCase();

      const existingLeave = await LeaveType.findOne({ code: leaveCode });

      if (existingLeave) {
        throw new Error("Leave code already exists");
      }

      return LeaveType.create({
        name: args.name,
        code: leaveCode,
        yearlyQuota: args.yearlyQuota,
        isCarryForward: args.isCarryForward,
        isProRata: args.isProRata,
      });
    },

    applyLeave: async (_, args, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user || user.accessLevel < EMPLOYEE) {
        throw new Error("Unauthorized");
      }

      await connectToDatabase(user.tenantId);

      const employeeId = getEmployeeIdByUid(user.uid);

      const { leaveTypeCode, fromDate, toDate, reason, type } = args;

      if (!["PAID", "UNPAID"].includes(type)) {
        throw new Error("Invalid leave type");
      }

      const start = new Date(fromDate);
      const end = new Date(toDate);

      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);

      const days = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;

      if (days <= 0) {
        throw new Error("Invalid date range");
      }

      const year = start.getFullYear();

      let leave = null;

      if (type === "PAID") {
        const balanceDoc = await LeaveBalance.findOne({
          employeeId,
          year,
          leaves: { $elemMatch: { leaveTypeCode } },
        });

        if (!balanceDoc) {
          throw new Error("Leave balance not initialized");
        }

        leave = balanceDoc.leaves.find(
          (l) => l.leaveTypeCode === leaveTypeCode,
        );

        if (!leave || leave.balance < days) {
          throw new Error(
            `Insufficient leave balance. Available: ${leave?.balance ?? 0}`,
          );
        }
      }

      const application = await Leave.create({
        employeeId,
        leaveTypeCode,
        leaveStartDate: start,
        leaveEndDate: end,
        reason,
        type,
        status: "PENDING",
        author: employeeId,
      });

      if (type === "PAID") {
        await LeaveBalance.updateOne(
          {
            employeeId,
            year,
            "leaves.leaveTypeCode": leaveTypeCode,
          },
          {
            $inc: {
              "leaves.$.balance": -days,
            },
          },
        );
      }

      const userDoc = await User.findById(user.uid).select(
        "firstName accessLevel reportsTo",
      );

      await notifyLeaveApplication({
        type: "apply",
        application,
        employeeId,
        firstName: userDoc.firstName,
        accessLevel: user.accessLevel,
        reportsTo: userDoc?.reportsTo,
      });

      return application;
    },

    approveLeave: async (_, { id, comments }, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user || user.accessLevel < MANAGER) {
        throw new Error("Unauthorized");
      }

      await connectToDatabase(user.tenantId);

      const managerId = getEmployeeIdByUid(user.uid);

      const application = await Leave.findById(id);
      if (!application) throw new Error("Leave request not found");

      if (application.status !== "PENDING") {
        throw new Error("Leave already processed");
      }

      application.status = "APPROVED";
      application.approvedBy = managerId;
      application.approvedOn = new Date();
      application.remarks = comments || null;

      await application.save();

      const employeeDoc = await User.findOne({
        employeeId: application.employeeId,
      }).select("firstName accessLevel reportsTo");

      await notifyLeaveApplication({
        type: "approve",
        application,
        employeeId: application.employeeId,
        firstName: employeeDoc.firstName,
        accessLevel: employeeDoc.accessLevel,
        reportsTo: employeeDoc?.reportsTo,
      });

      return application;
    },

    rejectLeave: async (_, { id, reason }, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user || user.accessLevel < MANAGER) {
        throw new Error("Unauthorized");
      }

      await connectToDatabase(user.tenantId);

      const managerId = getEmployeeIdByUid(user.uid);

      const application = await Leave.findById(id);
      if (!application) throw new Error("Leave request not found");

      if (application.status !== "PENDING") {
        throw new Error("Leave already processed");
      }

      const start = new Date(application.leaveStartDate);
      const end = new Date(application.leaveEndDate);
      const days = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;

      application.status = "REJECTED";
      application.rejectedBy = managerId;
      application.rejectedOn = new Date();
      application.remarks = reason;

      await application.save();

      await LeaveBalance.updateOne(
        {
          employeeId: application.employeeId,
          year: start.getFullYear(),
          "leaves.leaveTypeCode": application.leaveTypeCode,
        },
        {
          $inc: { "leaves.$.balance": days },
        },
      );

      const employeeDoc = await User.findOne({
        employeeId: application.employeeId,
      }).select("firstName accessLevel reportsTo");

      const result = await notifyLeaveApplication({
        type: "reject",
        application,
        employeeId: application.employeeId,
        firstName: employeeDoc.firstName,
        accessLevel: employeeDoc.accessLevel,
        reportsTo: employeeDoc?.reportsTo,
      });
      return application;
    },

    cancelLeaveRequest: async (_, { id }, context) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user) throw new Error("Unauthorized");

      await connectToDatabase(user.tenantId);

      const employeeId = getEmployeeIdByUid(user.uid);

      const application = await Leave.findById(id);
      if (!application) throw new Error("Leave request not found");

      if (application.employeeId !== employeeId) {
        throw new Error("Unauthorized to cancel this request");
      }

      if (application.status !== "PENDING") {
        throw new Error("Can only cancel pending requests");
      }

      const start = new Date(application.leaveStartDate);
      const end = new Date(application.leaveEndDate);
      const days = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;

      await Leave.findByIdAndDelete(id);

      await LeaveBalance.updateOne(
        {
          employeeId: application.employeeId,
          year: start.getFullYear(),
          "leaves.leaveTypeCode": application.leaveTypeCode,
        },
        {
          $inc: {
            "leaves.$.balance": days,
          },
        },
      );

      return true;
    },

    updateEmployeeLeaveBalanceBulk: async (
      _,
      { employeeId, year, balances },
      context,
    ) => {
      const authHeader = context.req?.headers?.get("authorization") || "";
      const token = authHeader.split("Bearer ")[1];

      const user = await validateUserToken(token);
      if (!user || user.accessLevel < MANAGER) {
        throw new Error("Unauthorized");
      }

      await connectToDatabase(user.tenantId);

      // Validate all leave types exist
      const codes = balances.map((b) => b.leaveTypeCode);
      const leaveTypes = await LeaveType.find({ code: { $in: codes } });
      if (leaveTypes.length !== codes.length) {
        throw new Error("One or more invalid leave type codes");
      }

      // Validate balances are non-negative
      for (const { leaveTypeCode, newBalance } of balances) {
        if (newBalance < 0) {
          throw new Error(`Balance for ${leaveTypeCode} cannot be negative`);
        }
      }

      // Fetch the record once for validation
      const leaveBalance = await LeaveBalance.findOne({ employeeId, year });
      if (!leaveBalance) throw new Error("Leave balance record not found");

      for (const { leaveTypeCode, newBalance } of balances) {
        const entry = leaveBalance.leaves.find(
          (l) => l.leaveTypeCode === leaveTypeCode,
        );
        if (!entry)
          throw new Error(
            `Leave type ${leaveTypeCode} not initialized for this employee`,
          );
        if (newBalance > entry.allocated) {
          throw new Error(
            `Balance for ${leaveTypeCode} cannot exceed allocated quota (${entry.allocated})`,
          );
        }
      }

      // Build a single $set update for all leave types at once
      const setPayload = {};
      for (const { leaveTypeCode, newBalance } of balances) {
        const idx = leaveBalance.leaves.findIndex(
          (l) => l.leaveTypeCode === leaveTypeCode,
        );
        if (idx !== -1) {
          setPayload[`leaves.${idx}.balance`] = newBalance;
        }
      }

      const updated = await LeaveBalance.findOneAndUpdate(
        { employeeId, year },
        { $set: setPayload },
        { new: true },
      );

      return updated;
    },
  },
};

export { leaveResolver };
