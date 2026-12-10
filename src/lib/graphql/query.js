const GET_LEAVE_BALANCE = `
  query getLeaveBalance($employeeId: ID, $year: Int!) {
    getLeaveBalance(employeeId: $employeeId, year: $year) {
      employeeId
      year
      createdAt
      leaves {
        leaveTypeCode
        allocated
        balance
      }
    }
  }
`;

const GET_LEAVE_REQUESTS = `
  query getAllLeaveRequests(
    $employeeId: ID
    $leaveTypeCode: String
    $status: LeaveStatus
  ) {
    getAllLeaveRequests(
      employeeId: $employeeId
      leaveTypeCode: $leaveTypeCode
      status: $status
    ) {
      _id
      employeeId
      leaveTypeCode
      reason
      type
      leaveStartDate
      leaveEndDate
      status
      author
      approvedBy
      approvedOn
      rejectedBy
      rejectedOn
      remarks
      createdAt
      updatedAt
    }
  }
`;

const GET_MY_LEAVE_REQUESTS = `
  query getMyLeaveRequests($status: LeaveStatus) {
    getMyLeaveRequests(status: $status) {
      _id
      employeeId
      leaveTypeCode
      reason
      leaveStartDate
      leaveEndDate
      status
      type
      approvedBy
      approvedOn
      rejectedBy
      rejectedOn
      remarks
      createdAt
    }
  }
`;

const GET_ALL_EMPLOYEES_LEAVE_BALANCE = `
  query GetAllEmployeesLeaveBalance($year: Int!, $searchTerm: String, $page: Int, $limit: Int) {
    getAllEmployeesLeaveBalance(year: $year, searchTerm: $searchTerm, page: $page, limit: $limit) {
      data {
        employeeId
        name
        leaves {
          allocated
          balance
          code
          taken
        }
        totalTaken
      }
      totalCount
      totalPages
      currentPage
    }
  }
`;

const GET_LEAVE_BALANCE_STATS = `
  query GetLeaveBalanceStats($year: Int!) {
    getLeaveBalanceStats(year: $year) {
      totalEmployees
      totalSL
      totalPL
      totalLWP
    }
  }
`;

export {
  GET_LEAVE_BALANCE,
  GET_MY_LEAVE_REQUESTS,
  GET_LEAVE_REQUESTS,
  GET_ALL_EMPLOYEES_LEAVE_BALANCE,
  GET_LEAVE_BALANCE_STATS,
};
