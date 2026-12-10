const leaveTypeDefs = /* GraphQL */ `
  scalar Date

  input LeaveBalanceInput {
    leaveTypeCode: String!
    newBalance: Int!
  }

  enum LeaveStatus {
    PENDING
    APPROVED
    REJECTED
  }

  type EmployeeBasic {
    employeeId: ID!
    name: String
  }

  type LeaveType {
    _id: ID!
    name: String!
    code: String!
    yearlyQuota: Int!
    isCarryForward: Boolean!
    isProRata: Boolean!
    createdAt: Date
    updatedAt: Date
  }

  type LeaveRequest {
    _id: ID!
    employeeId: ID!
    leaveTypeCode: String!
    reason: String
    leaveStartDate: Date!
    leaveEndDate: Date!
    status: LeaveStatus!
    author: String
    type: String!
    approvedBy: ID
    approvedOn: Date
    rejectedBy: ID
    rejectedOn: Date
    remarks: String
    createdAt: Date!
    updatedAt: Date
  }

  type LeaveBalanceItem {
    leaveTypeCode: String!
    allocated: Int!
    balance: Int!
  }

  type LeaveBalance {
    _id: ID!
    employeeId: ID!
    year: Int!
    leaves: [LeaveBalanceItem!]!
    createdAt: Date!
    updatedAt: Date!
  }

  type EmployeeLeaveItem {
    code: String!
    allocated: Int!
    balance: Int!
    taken: Int!
  }

  type EmployeeLeaveData {
    employeeId: ID!
    name: String!
    role: String
    leaves: [EmployeeLeaveItem!]!
    totalTaken: Int!
  }

  type PaginatedEmployeeLeaveData {
    data: [EmployeeLeaveData!]!
    totalCount: Int!
    totalPages: Int!
    currentPage: Int!
  }

  type LeaveBalanceStats {
    totalEmployees: Int!
    totalSL: Int!
    totalPL: Int!
    totalLWP: Int!
  }

  extend type Query {
    getAllLeaveRequests(
      status: LeaveStatus
      employeeId: ID
      leaveTypeCode: String
    ): [LeaveRequest!]!

    getMyLeaveRequests(status: LeaveStatus): [LeaveRequest!]!

    getLeaveBalance(employeeId: ID, year: Int!): LeaveBalance

    getLeaveTypes: [LeaveType!]!

    getAllEmployeesLeaveBalance(
      year: Int!
      searchTerm: String
      page: Int
      limit: Int
    ): PaginatedEmployeeLeaveData!

    getLeaveBalanceStats(year: Int!): LeaveBalanceStats!
  }

  extend type Mutation {
    createLeave(
      name: String!
      code: String!
      yearlyQuota: Int!
      isCarryForward: Boolean!
      isProRata: Boolean!
    ): LeaveType!

    applyLeave(
      leaveTypeCode: String!
      type: String!
      fromDate: Date!
      toDate: Date!
      reason: String
    ): LeaveRequest!

    approveLeave(id: ID!, comments: String): LeaveRequest!

    rejectLeave(id: ID!, reason: String!): LeaveRequest!

    cancelLeaveRequest(id: ID!): Boolean!

    updateEmployeeLeaveBalanceBulk(
      employeeId: ID!
      year: Int!
      balances: [LeaveBalanceInput!]!
    ): LeaveBalance!

    initializeLeaveBalance(employeeId: ID!, year: Int!): LeaveBalance!
  }
`;

export { leaveTypeDefs };
