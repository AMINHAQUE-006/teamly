import { schema } from "@/lib/graphql/schema";
import { ApolloServer } from "@apollo/server";
import { ApolloServerPluginLandingPageLocalDefault } from "@apollo/server/plugin/landingPage/default";
import { startServerAndCreateNextHandler } from "@as-integrations/next";

const server = new ApolloServer({
  schema,
  plugins: [ApolloServerPluginLandingPageLocalDefault({ embed: true })],
});

const handler = startServerAndCreateNextHandler(server, {
  context: async (req) => {
    const authHeader = req.headers.get("authorization") || "";
    const authToken = authHeader.split("Bearer ")[1] || null;

    return {
      req,
      authToken,
    };
  },
});

export { handler as GET, handler as POST };
