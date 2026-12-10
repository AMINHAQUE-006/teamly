"use client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { formatDateTime } from "@/utils/dateTime";
import Image from "next/image";
import Link from "next/link";
import getTenantById from "@/utils/getTenantById";

const UserCard = ({ employee }) => {
  const {
    displayName,
    firstName,
    middleName,
    lastName,
    email,
    designation,
    employeeId,
    joiningDate,
    department,
    photoURL,
    _id,
    bloodGroup,
  } = employee;

  const tenantId = _id?.split("-")?.[0];
  const tenant = getTenantById(tenantId);

  return (
    <Card className="max-w-80 aspect-[1/1.59259259] flex flex-col items-end justify-between shadow-inner">
      <CardHeader className="ffcicjc w-full">
        <Image
          src={`/tenants/${tenantId}/full-logo.png`}
          alt={tenantId || `company logo`}
          height={80}
          width={127.4}
          className="max-h-20 rouned rounded"
        />
        <h2 className="text-center font-medium">
          {tenant.name || "company name"}
        </h2>

        <div className="w-full ffcicjc gap-2 pt-6">
          <Avatar className="rounded size-28">
            <AvatarImage src={photoURL} alt={firstName} className=" " />
            <AvatarFallback className="uppercase rounded">
              {displayName?.charAt(0) ||
                firstName?.charAt(0) ||
                email?.charAt(0) ||
                "a"}
            </AvatarFallback>
          </Avatar>

          <div className="ffcicjc">
            <CardTitle>{`${firstName || displayName} ${middleName || ""} ${
              lastName || ""
            }`}</CardTitle>
            <CardDescription className="text-xs">{employeeId}</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="text-sm text-muted-foreground w-full">
        {designation && <p>{designation}</p>}

        {department && <p>Dept.: {department}</p>}
        <p>Blood Group: {bloodGroup || "NA"}</p>
        {joiningDate && (
          <p>Joined on {formatDateTime(joiningDate, "dd MMM yyyy")}</p>
        )}

      </CardContent>
      <CardFooter className="text-xs font-medium text-muted-foreground ffcicjc pt-6 border-t">
        <p className="text-start w-full">
          Office: {tenant.address || "office address"}
        </p>
        <p className="text-start w-full text-[0.65rem] mt-2">
          System generated Attend QR ID Card. Read{" "}
          <Link
            className="text-chart-1"
            href={"https://attendqr.vercel.app/privacy"}
          >
            policies
          </Link>
          .
        </p>
      </CardFooter>
    </Card>
  );
};

export default UserCard;
