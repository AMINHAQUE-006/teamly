import { GraphQLScalarType, Kind } from "graphql";

export const DateScalar = new GraphQLScalarType({
  name: "Date",
  description: "ISO date scalar",

  // Server → Client
  serialize(value) {
    const date = value instanceof Date ? value : new Date(value);

    if (isNaN(date.getTime())) {
      throw new TypeError(`DateScalar serialize: Invalid date ${value}`);
    }

    return date.toISOString();
  },

  // Client variables → Server
  parseValue(value) {
    const date = new Date(value);

    if (isNaN(date.getTime())) {
      throw new TypeError(`DateScalar parseValue: Invalid date ${value}`);
    }

    return date;
  },

  // Inline literals → Server
  parseLiteral(ast) {
    if (ast.kind === Kind.STRING || ast.kind === Kind.INT) {
      const date = new Date(ast.value);

      if (isNaN(date.getTime())) {
        throw new TypeError(
          `DateScalar parseLiteral: Invalid date ${ast.value}`
        );
      }

      return date;
    }

    return null;
  },
});
