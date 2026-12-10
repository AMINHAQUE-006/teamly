const APPROVE_LEAVE = `
  mutation approveLeave($id: ID!, $comments: String) {
    approveLeave(id: $id, comments: $comments) {
      _id
      status
      approvedBy
      approvedOn
      remarks
    }
  }
`;

const REJECT_LEAVE = `
  mutation rejectLeave($id: ID!, $reason: String!) {
    rejectLeave(id: $id, reason: $reason) {
      _id
      status
      rejectedBy
      rejectedOn
      remarks
    }
  }
`;

const UPDATE_EMPLOYEE_LEAVE_BALANCE_BULK = `
  mutation UpdateEmployeeLeaveBalanceBulk(
    $employeeId: ID!
    $year: Int!
    $balances: [LeaveBalanceInput!]!
  ) {
    updateEmployeeLeaveBalanceBulk(
      employeeId: $employeeId
      year: $year
      balances: $balances
    ) {
      _id
      employeeId
      year
    }
  }
`;

export {
  APPROVE_LEAVE,
  REJECT_LEAVE,
  UPDATE_EMPLOYEE_LEAVE_BALANCE_BULK,
};
