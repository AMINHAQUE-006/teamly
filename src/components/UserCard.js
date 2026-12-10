"use client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Edit,
  MailCheck,
  MailWarning,
} from "lucide-react";
import Link from "next/link";
import { getAccessLevelName } from "@/utils/accessLevels";
import { formatDateTime } from "@/utils/dateTime";

const UserCard = ({
  employee,
  showAdminOptions = false,
  adminOptions = {},
}) => {
  const {
    displayName,
    firstName,
    middleName,
    lastName,
    email,
    phoneNumber,
    accessLevel,
    designation,
    employeeId,
    joiningDate,
    department,
    photoURL,
    emailVerified,
    reportsTo,
  } = employee;

  const { editPath } = adminOptions;

  return (
    <Card className="max-w-md w-full relative">
      <div className="ficjc -translate-y-6">
        <Avatar>
          <AvatarImage src={photoURL} alt={firstName} />
          <AvatarFallback className="uppercase">
            {displayName?.charAt(0) ||
              firstName?.charAt(0) ||
              email?.charAt(0) ||
              "a"}
          </AvatarFallback>
        </Avatar>
      </div>
      <CardHeader className="flex flex-row items-center pt-0 pb-4">
        <div>
          <CardTitle className="truncate max-w-xs">{`${
            firstName || displayName
          } ${middleName || ""} ${lastName || ""}`}</CardTitle>
          <CardDescription className="truncate max-w-xs">
            {employeeId}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-2 text-sm text-muted-foreground">
          {reportsTo && <p>Reporting: {reportsTo}</p>}
          <p className="ffricjs [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:mr-1">
            {emailVerified ? (
              <MailCheck />
            ) : (
              showAdminOptions ? "" : <MailWarning />
            )}
            {email}
          </p>
          {designation && <p>Designation: {designation}</p>}
          {department && <p>Department: {department}</p>}

          {accessLevel && (
            <div className="flex items-center space-x-2">
              <p>User Type: {getAccessLevelName(accessLevel)}</p>
            </div>
          )}

          <div className="space-y-1">
            {phoneNumber && <p>Phone: {phoneNumber}</p>}
          </div>
          {joiningDate && (
            <p>Joining Date: {formatDateTime(joiningDate, "dd MMM yyyy")}</p>
          )}
        </div>
      </CardContent>

      {showAdminOptions && (
        <CardFooter className="ficje">
          <Link href={editPath} passHref>
            <Button className="w-full">
              Edit <Edit />
            </Button>
          </Link>
        </CardFooter>
      )}

    </Card>
  );
};

export default UserCard;
