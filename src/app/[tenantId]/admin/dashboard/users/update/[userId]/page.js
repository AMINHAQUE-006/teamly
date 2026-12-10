"use client";

import { useEffect, useState } from "react";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { getAccessLevelName } from "@/utils/accessLevels";
import { useAuth } from "@/contexts/authContext";
import { useToast } from "@/hooks/use-toast";
import { useParams, useRouter } from "next/navigation";
import { getAuthToken } from "@/utils/clientCookieManagement";
import { formatDateTime } from "@/utils/dateTime";
import Loader from "@/components/Loader";
import { useQuery } from "@tanstack/react-query";
import { graphqlFetch } from "@/services/graphqlFetchSerivce";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const employeeSchema = z
  .object({
    employeeId: z
      .string()
      .min(4, "Employee ID is required with a minimum of 4 characters."),
    reportsTo: z.string().min(4, "Reporting Person's Employee ID is required."),
    firstName: z.string().min(1, "First name is required."),
    lastName: z.string().optional(),
    middleName: z.string().optional(),
    gender: z
      .string()
      .min(1, "Gender is required")
      .refine((val) => ["male", "female", "other"].includes(val), {
        message: "Invalid gender",
      }),
    email: z.string().email("Invalid email address."),
    phoneNumber: z
      .string()
      .regex(/^[0-9]{10}$/, "Phone number must be 10 digits."),
    accessLevel: z.number().int().min(1).max(4, "Invalid access level."),
    designation: z.string().min(1, "Designation is required."),
    joiningDate: z.string().min(1, "Joining date is required."),
    department: z.string().min(1, "Department is required."),
    dateOfBirth: z.string().min(1, "Date of birth is required."),
  });

const GET_REPORTSTO = `#graphql
  query {
    searchUser {
      employeeId
      firstName
      middleName
      lastName
    }
  }
`;

export default function EmployeeUpdateFormwithTherUserId() {
  const { loading, currentUser } = useAuth();
  const { toast } = useToast();
  const { userId } = useParams();
  const [loadingUserData, setLoadingUserData] = useState(false);
  const router = useRouter();

  // ReportsTo combobox state
  const [open, setOpen] = useState(false);
  const [reportsToValue, setReportsToValue] = useState("");

  const authToken = getAuthToken();

  const {
    isPending: isPendingReportsTo,
    error: errorReportsTo,
    data: dataReportsTo,
  } = useQuery({
    queryKey: ["reportTo"],
    queryFn: () => graphqlFetch(GET_REPORTSTO, authToken),
  });

  const form = useForm({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      employeeId: userId || "",
      reportsTo: "",
      firstName: "",
      lastName: "",
      middleName: "",
      gender: "",
      email: "",
      phoneNumber: "",
      accessLevel: 1,
      designation: "",
      joiningDate: "",
      department: "",
      dateOfBirth: "",
    },
  });

  // Fetch existing user details on page load
  useEffect(() => {
    const fetchUserDetails = async () => {
      setLoadingUserData(true);
      const authToken = getAuthToken();

      try {
        const response = await fetch(
          `/api/v0/admin/users?employeeId=${userId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${authToken}`,
            },
          },
        );

        const result = await response.json();

        response.status === 403 && router.push("/admin/dashboard/users");

        if (!response.ok) {
          throw new Error(
            result.error || "An error occurred while fetching the user.",
          );
        }

        const userData = result.user;

        // Sync reportsTo combobox state
        setReportsToValue(userData.reportsTo || "");

        form.reset({
          employeeId: userData.employeeId,
          firstName: userData.firstName || "",
          lastName: userData.lastName || "",
          middleName: userData.middleName || "",
          email: userData.email || "",
          phoneNumber: userData.phoneNumber?.replace("+91", "") || "",
          accessLevel: userData.accessLevel || 1,
          designation: userData.designation || "",
          joiningDate:
            (userData.joiningDate &&
              formatDateTime(userData.joiningDate, "yyyy-MM-dd")) ||
            "",
          department: userData.department || "",
          reportsTo: userData.reportsTo || "",
        });

        setLoadingUserData(false);
      } catch (error) {
        toast({
          title: "Oops",
          description: error?.message,
          variant: "destructive",
        });
      }
    };

    if (userId) {
      fetchUserDetails();
    }
  }, [userId]);

  const onSubmit = async (data) => {
    const formattedData = {
      ...data,
      phoneNumber: `+91${data?.phoneNumber?.trim()}`,
      employeeId: data.employeeId?.trim(),
      email: data.email?.toLowerCase(),
      reportsTo: reportsToValue?.trim(),
    };

    const authToken = getAuthToken();

    try {
      const response = await fetch(`/api/v0/admin/users`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(formattedData),
      });

      response.status === 403 && router.push("/admin/dashboard/users");

      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          result.error || "An error occurred while updating the user.",
        );
      }

      form.reset();
      toast({
        title: "Yay",
        description: "User details updated successfully!",
      });
      router.push("/admin/dashboard/users");
    } catch (error) {
      toast({
        title: "Oops",
        description: error?.message,
        variant: "destructive",
      });
    }
  };

  if (loading || loadingUserData) return <Loader />;

  return (
    <div className="container px-4 py-12 min-h-screen w-full ffcicjc gap-6">
      <Form {...form}>
        <form
          className="max-w-md xl:max-w-5xl w-full space-y-6"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <div className="ffcisjc w-full">
            <h1>Update User Details</h1>
            <h2 className="text-sm">
              Update the user details of a user on Attend QR.
            </h2>
          </div>

          <div className="space-y-6 xl:space-y-0 max-w-md xl:max-w-5xl xl:grid xl:grid-cols-2 xl:gap-6 w-full">
            {/* Employee ID Field */}
            <FormField
              control={form.control}
              name="employeeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employee ID</FormLabel>
                  <FormControl>
                    <Input
                      disabled={true}
                      placeholder="Employee ID"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Reports To Combobox */}
            <FormField
              control={form.control}
              name="reportsTo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reports To (Emp. ID)</FormLabel>
                  <br />
                  <FormControl>
                    <Popover open={open} onOpenChange={setOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={open}
                          className="w-full justify-between"
                        >
                          {reportsToValue && dataReportsTo?.searchUser
                            ? (() => {
                                const selectedUser =
                                  dataReportsTo.searchUser.find(
                                    (user) =>
                                      user.employeeId === reportsToValue,
                                  );
                                return selectedUser
                                  ? `${selectedUser.firstName}${selectedUser.middleName ? ` ${selectedUser.middleName}` : ""}${selectedUser.lastName ? ` ${selectedUser.lastName}` : ""} (${selectedUser.employeeId})`
                                  : reportsToValue;
                              })()
                            : "Select Employee"}
                          <ChevronsUpDown className="opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="p-0 w-(--radix-popover-trigger-width)">
                        <Command>
                          <CommandInput
                            placeholder="Search employee..."
                            className="h-9"
                          />
                          <CommandList>
                            {errorReportsTo ||
                            !dataReportsTo?.searchUser ||
                            dataReportsTo.searchUser.length === 0 ? (
                              <CommandEmpty>No Employee found.</CommandEmpty>
                            ) : (
                              <CommandGroup>
                                {dataReportsTo.searchUser.map((user) => {
                                  const searchValue =
                                    `${user.firstName} ${user.middleName || ""} ${user.lastName || ""} ${user.employeeId}`.toLowerCase();
                                  return (
                                    <CommandItem
                                      key={user.employeeId}
                                      value={searchValue}
                                      onSelect={() => {
                                        const finalValue =
                                          reportsToValue === user.employeeId
                                            ? ""
                                            : user.employeeId;
                                        setReportsToValue(finalValue);
                                        form.setValue("reportsTo", finalValue, {
                                          shouldValidate: true,
                                        });
                                        setOpen(false);
                                      }}
                                    >
                                      <span>
                                        {user.firstName}
                                        {user.middleName
                                          ? ` ${user.middleName}`
                                          : ""}
                                        {user.lastName
                                          ? ` ${user.lastName}`
                                          : ""}{" "}
                                        ({user.employeeId})
                                      </span>
                                      <Check
                                        className={cn(
                                          "ml-auto",
                                          reportsToValue === user.employeeId
                                            ? "opacity-100"
                                            : "opacity-0",
                                        )}
                                      />
                                    </CommandItem>
                                  );
                                })}
                              </CommandGroup>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* First Name Field */}
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="First Name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Middle Name Field */}
            <FormField
              control={form.control}
              name="middleName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Middle Name</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="Middle Name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Last Name Field */}
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last Name</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="Last Name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Gender Field */}
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <FormControl>
                    <Select
                      disabled={form.formState.isSubmitting}
                      value={field.value}
                      onValueChange={(value) => field.onChange(value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Email Field */}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="email@example.com"
                      type="email"
                      className="lowercase"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Phone Number Field */}
            <FormField
              control={form.control}
              name="phoneNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="98XX43XX87"
                      maxLength={10}
                      type="tel"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Access Level Field */}
            <FormField
              control={form.control}
              name="accessLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Access Level</FormLabel>
                  <FormControl>
                    <Select
                      disabled={form.formState.isSubmitting}
                      value={field.value}
                      onValueChange={(value) => field.onChange(Number(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Access Level">
                          {field.value
                            ? `${field.value} - ${getAccessLevelName(field.value)}`
                            : "Select Access Level"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from(
                          { length: currentUser?.accessLevel - 1 },
                          (_, index) => (
                            <SelectItem key={index + 1} value={index + 1}>
                              {`${index + 1} - ${getAccessLevelName(index + 1)}`}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Designation Field */}
            <FormField
              control={form.control}
              name="designation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Designation</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="Enter Designation"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Joining Date Field */}
            <FormField
              control={form.control}
              name="joiningDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Joining Date</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="Joining Date"
                      type="date"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* DATE OF BIRTH */}
            <FormField
              control={form.control}
              name="dateOfBirth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date of Birth</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="Date of Birth"
                      type="date"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Department Field */}
            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="Department"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Save Button */}
            <div className="fieje">
              <Button
                type="submit"
                className="w-full"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
