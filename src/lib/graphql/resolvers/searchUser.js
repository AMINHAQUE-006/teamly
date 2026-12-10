import { validateUserToken } from "@/lib/authUtils";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";

const MIN_REQUIRED_ACCESS_LEVEL = 2;

const searchUserResolver = {
  Query: {
    searchUser: async (_, { searchTerm }, context) => {
      try {
        // Extract token
        const authHeader = context.req?.headers?.get("authorization") || "";
        const authToken = authHeader.split("Bearer ")[1] || null;

        // Validate token
        const user = await validateUserToken(authToken);
        if (!user || user.accessLevel < MIN_REQUIRED_ACCESS_LEVEL) {
          throw new Error(
            "Unauthorized: Only managers or higher can search users.",
          );
        }

        // Connect to tenant DB
        await connectToDatabase(user?.tenantId);

        // Prepare regex for case-insensitive partial matches
        const regex = new RegExp(searchTerm, "i");

        // Build search filter (name or employeeId)
        const searchFilter = {
          $or: [
            { firstName: { $regex: regex } },
            { middleName: { $regex: regex } },
            { lastName: { $regex: regex } },
            { employeeId: { $regex: regex } },
            {
              $expr: {
                $regexMatch: {
                  input: { $concat: ["$firstName", " ", "$lastName"] },
                  regex: regex,
                },
              },
            },
          ],
        };

        // Execute search
        const users = await User.find(searchFilter)
          .select("-password")
          .sort({ createdAt: -1 });

        return users;
      } catch (error) {
        console.error("Error searching users:", error);
        throw new Error(`Error: ${error.message}`);
      }
    },
  },
};

export { searchUserResolver };
