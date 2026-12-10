import { makeExecutableSchema } from "@graphql-tools/schema";
import { searchTypeDefs } from "./schemas/searchUser";
import { searchUserResolver } from "./resolvers/searchUser";
import { DateScalar } from "./scalars/dateScalar";
import { leaveResolver } from "./resolvers/leave";
import { leaveTypeDefs } from "./schemas/leave";

const scalarResolvers = {
  Date: DateScalar,
};

const typeDefs = [
  `type Query`,
  `type Mutation { _empty: String }`,
  searchTypeDefs,
  leaveTypeDefs,
];

const resolvers = [
  scalarResolvers,
  searchUserResolver,
  leaveResolver,
];

export const schema = makeExecutableSchema({
  typeDefs,
  resolvers,
});
