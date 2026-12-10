const searchTypeDefs = /* GraphQL */ `

type User {
    employeeId: String
    firstName: String
    middleName: String
    lastName: String
  }

  extend type Query {
    searchUser(searchTerm: String): [User!]!
  }
`;

export { searchTypeDefs };
