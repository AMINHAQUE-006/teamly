import { NextResponse } from "next/server";
import { validateUserToken } from "@/lib/authUtils"; // Import the utility function
import { auth } from "@/firebase/server"; // Firebase Admin SDK instance
import User from "@/models/User";
import connectToDatabase from "@/lib/db";
import tenants from "@/config/tenants";

// Create User (Admin/HR only)
export async function POST(request) {
  try {
    // Extract token from request headers
    const authToken =
      request.headers.get("authorization")?.split("Bearer ")[1] || null;

    // Validate the user and retrieve accessLevel
    const user = await validateUserToken(authToken);

    const tenantConfig = tenants[user?.tenantId];

    if (!tenantConfig) {
      return NextResponse.json(
        { error: "Invalid tenant configuration" },
        { status: 400 },
      );
    }

    const {
      firstName,
      middleName,
      lastName,
      gender,
      email,
      phoneNumber,
      password,
      accessLevel,
      designation,
      employeeId,
      joiningDate,  
      dateOfBirth,
      department,
      reportsTo,
    } = await request.json();

    // Check if user is authorized to create other users
    // Only users with accessLevel >= 3 (Admin/HR) can create accounts
    if (!user || user.accessLevel < 2) {
      return NextResponse.json(
        {
          error:
            "Unauthorized: Only admins or HR or managers can create accounts",
        },
        { status: 403 },
      );
    }

    // Validate the provided accessLevel for the new user
    if (![1, 2, 3, 4].includes(accessLevel)) {
      return NextResponse.json(
        { error: "Invalid accessLevel provided" },
        { status: 400 },
      );
    }

    // Restrict creation of Admins and HRs based on current counts

    await connectToDatabase(user?.tenantId);

    // Create user logic (using Firebase Admin SDK)
    const newUser = await auth.createUser({
      displayName: `${firstName} ${middleName} ${lastName}`?.trim(),
      uid: `${user?.tenantId}-${employeeId}`,
      email,
      phoneNumber,
      password,
      disabled: false,
      emailVerified: false,
    });

    // Assign custom claims with the appropriate access level
    await auth.setCustomUserClaims(newUser.uid, {
      accessLevel,
      tenantId: user?.tenantId,
    });

    // Create the employee record
    const newUserForMongoDb = new User({
      _id: newUser.uid,
      employeeId,
      firstName,
      middleName,
      lastName,
      gender,
      email,
      phoneNumber,
      accessLevel,
      designation,
      joiningDate,
      dateOfBirth,
      department,
      reportsTo,
    });

    await newUserForMongoDb.save();

    return NextResponse.json({
      message: "User created successfully",
      userId: newUser.uid,
      accessLevel,
    });
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json(
      { error: `Error: ${error.message}` },
      { status: 500 },
    );
  }
}

// Delete User (Higher accessLevel can delete lower accessLevel users)
export async function DELETE(request) {
  try {
    // Extract token from request headers
    const authToken =
      request.headers.get("authorization")?.split("Bearer ")[1] || null;

    // Validate the user and retrieve roles
    const user = await validateUserToken(authToken);

    const tenantConfig = tenants[user?.tenantId];

    if (!tenantConfig) {
      return NextResponse.json(
        { error: "Invalid tenant configuration" },
        { status: 400 },
      );
    }

    // Check if user is authorized to delete others (only users with accessLevel >= 3 can delete)
    if (!user || user.accessLevel < 2) {
      return NextResponse.json(
        {
          error:
            "Unauthorized: Only admins, HRs, managers, or higher access levels can delete users",
        },
        { status: 403 },
      );
    }

    const { identifier, provider } = await request.json(); // Get the target user's identifier

    let targetUser;

    if (provider === "email") {
      targetUser = await auth.getUserByEmail(identifier);
    }

    if (provider === "employeeId") {
      // Find the user by employeeId in MongoDB
      targetUser = await auth.getUser(`${user?.tenantId}-${identifier}`);
    }

    if (provider === "phone") {
      targetUser = await auth.getUserByPhoneNumber(`${identifier}`);
    }

    // If the target user does not exist, return error
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if the requesting user's accessLevel is higher than the target user's accessLevel
    if (
      user.accessLevel <= targetUser.customClaims?.accessLevel &&
      user?.tenantId !== targetUser.customClaims?.tenantId
    ) {
      return NextResponse.json(
        {
          error:
            "Unauthorized: Cannot delete users with equal or higher access level or of other tenantId",
        },
        { status: 403 },
      );
    }
    await connectToDatabase(user?.tenantId);
    // Perform the deletion of the target user from Firebase
    await auth.deleteUser(targetUser.uid);

    // Also delete the user from MongoDB using the UID
    await User.deleteOne({ _id: targetUser.uid });

    return NextResponse.json(
      { message: "User deleted successfully" },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error deleting user:", error);
    return NextResponse.json(
      { error: `Error: ${error.message}` },
      { status: 500 },
    );
  }
}

// Fetch Users from MongoDB
export async function GET(request) {
  try {
    const authToken =
      request.headers.get("authorization")?.split("Bearer ")[1] || null;

    const user = await validateUserToken(authToken);

    const tenantConfig = tenants[user?.tenantId];

    if (!tenantConfig) {
      return NextResponse.json(
        { error: "Invalid tenant configuration" },
        { status: 400 },
      );
    }

    if (!user || !user.accessLevel) {
      return NextResponse.json(
        { error: "Unauthorized: Insufficient permissions" },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get("employeeId") || null;
    const search = searchParams.get("search")?.trim() || null;
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") || "12", 10)),
    );
    const skip = (page - 1) * limit;

    await connectToDatabase(user?.tenantId);

    if (employeeId) {
      const userDetails = await User.findOne({ employeeId });

      if (!userDetails) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      if (
        user.accessLevel < userDetails.accessLevel &&
        user?.uid !== userDetails._id
      ) {
        return NextResponse.json(
          {
            error:
              "Unauthorized: Insufficient permissions to view this user's data",
          },
          { status: 403 },
        );
      }

      return NextResponse.json({ user: userDetails });
    }

    const baseFilter = {
      $or: [{ accessLevel: { $lt: user.accessLevel } }, { _id: user.uid }],
    };

    const searchFilter = search
      ? {
          $and: [
            baseFilter,
            {
              $or: [
                { firstName: { $regex: search, $options: "i" } },
                { lastName: { $regex: search, $options: "i" } },
                {
                  $expr: {
                    $regexMatch: {
                      input: { $concat: ["$firstName", " ", "$lastName"] },
                      regex: search,
                      options: "i",
                    },
                  },
                },
                { employeeId: { $regex: search, $options: "i" } },
              ],
            },
          ],
        }
      : baseFilter;

    const [users, total] = await Promise.all([
      User.find(searchFilter)
        .sort({ createdAt: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(searchFilter),
    ]);

    return NextResponse.json({
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching user data:", error);
    return NextResponse.json(
      { error: `Error: ${error.message}` },
      { status: 500 },
    );
  }
}
// Patch User (Admin/HR can update other users with lower access levels in the same tenant)
export async function PATCH(request) {
  try {
    // Extract token from request headers
    const authToken =
      request.headers.get("authorization")?.split("Bearer ")[1] || null;

    // Validate the user and retrieve roles
    const user = await validateUserToken(authToken);

    const tenantConfig = tenants[user?.tenantId];

    if (!tenantConfig) {
      return NextResponse.json(
        { error: "Invalid tenant configuration" },
        { status: 400 },
      );
    }

    const {
      employeeId,
      firstName,
      middleName,
      lastName,
      gender,
      email,
      phoneNumber,
      accessLevel,
      designation,
      joiningDate,
      dateOfBirth,
      department,
      reportsTo,
    } = await request.json();

    // Check if user is authorized to update other users (only users with accessLevel >= 3 can update)
    if (!user || user.accessLevel < 2) {
      return NextResponse.json(
        { error: "Unauthorized: Insufficient permissions" },
        { status: 403 },
      );
    }

    const targetUserUid = `indiminds-${employeeId}`;
    // Fetch the target user from Firebase using the uid (employeeId)
    const targetUser = await auth.getUser(targetUserUid);

    // Ensure both users are in the same tenantId
    if (user?.tenantId !== targetUser.customClaims?.tenantId) {
      return NextResponse.json(
        { error: "Unauthorized: Users belong to different tenants" },
        { status: 403 },
      );
    }

    // Ensure the requesting user has a higher access level than the target user
    if (user.accessLevel <= targetUser.customClaims?.accessLevel) {
      return NextResponse.json(
        {
          error:
            "Unauthorized: Cannot update users with equal or higher access level",
        },
        { status: 403 },
      );
    }

    // Update user in Firebase Authentication
    await auth.updateUser(targetUserUid, {
      displayName: `${firstName} ${middleName} ${lastName}`?.trim(),
      phoneNumber,
      email,
    });

    // Assign custom claims with the appropriate access level
    const existingClaims = targetUser.customClaims || {};
    await auth.setCustomUserClaims(targetUserUid, {
      ...existingClaims,
      accessLevel,
      tenantId: user.tenantId, // only if you’re sure it should be updated
    });

    // Update user in MongoDB
    await connectToDatabase(user?.tenantId);
    const updatedUser = await User.findByIdAndUpdate(
      targetUserUid,
      {
        firstName,
        middleName,
        lastName,
        gender,
        email,
        phoneNumber,
        accessLevel,
        designation,
        joiningDate,
        dateOfBirth,
        department,
        reportsTo,
      },
      { new: true }, // Return the updated document
    );

    // If MongoDB update fails
    if (!updatedUser) {
      return NextResponse.json(
        { error: "Failed to update user in MongoDB" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      message: "User updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json(
      { error: `Error: ${error.message}` },
      { status: 500 },
    );
  }
}
