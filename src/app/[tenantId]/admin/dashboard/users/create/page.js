"use client";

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
import { getAuthToken } from "@/utils/clientCookieManagement";
import { useAuth } from "@/contexts/authContext";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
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

export const getGenders = (level) => {
  const accessLevels = {
    1: "Employee",
    2: "Manager",
    3: "HR",
    4: "Admin",
    5: "Root",
  };

  return accessLevels[level] || "Unknown"; // Default to "Unknown" if no match is found
};

const employeeSchema = z
  .object({
    employeeId: z
      .string()
      .min(4, "Employee ID is required with minimum 4 caracter"),
    reportsTo: z.string().min(4, "Repoting Person's Employee ID is required."),
    firstName: z.string().min(1, "First name is required."),
    lastName: z.string().optional(),
    middleName: z.string().optional(),
    dateOfBirth: z.string().min(1, "Date of birth is required."),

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
    password: z.string().min(6, "Password must be at least 6 characters long."),
    accessLevel: z.number().int().min(1).max(4, "Invalid access level."),
    designation: z.string().min(1, "Designation is required."),

    joiningDate: z.string().min(1, "Joining date is required."),
    department: z.string().min(1, "Department is required."),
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

export default function EmployeeRegistrationForm() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  const { currentUser } = useAuth();
  const authToken = getAuthToken();

  const { toast } = useToast();
  const form = useForm({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      middleName: "",
      gender: "",
      email: "",
      phoneNumber: "",
      password: "",
      accessLevel: 1,
      designation: "",
      employeeId: "", // Dynamically set the userId from the route
      joiningDate: "",
      department: "",
      reportsTo: "", // New required field
      dateOfBirth: "",
    },
  });

  const { data: data1 } = useQuery({
    queryKey: ["reportTo"],
    queryFn: () => graphqlFetch(GET_REPORTSTO, authToken),
  });

  const onSubmit = async (data) => {
    console.log("data : ", data);
    const formattedData = {
      ...data,
      phoneNumber: `+91${data?.phoneNumber?.trim()}`,
      employeeId: data.employeeId?.trim(),
      email: data.email?.toLowerCase(),
      reportsTo: value?.trim(),
    };

    const authToken = getAuthToken();

    try {
      const response = await fetch("/api/v0/admin/users", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(formattedData),
      });

      // Try to parse the response as JSON
      const result = await response.json();

      // Check if the response is OK (status 2xx)
      if (!response.ok) {
        // If not OK, throw an error with the message from the result
        throw new Error(result.error || "Failed to create user!");
      }
      form.reset();
      toast({
        title: "Yey",
        description: "User registered successfully!",
      });
    } catch (error) {
      toast({
        title: "Oops",
        description: `${error?.message?.replace("Firebase: ", "")}`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container px-4 py-12 min-h-screen w-full ffcicjc gap-6">
      <Form {...form}>
        <form
          className="max-w-md xl:max-w-5xl w-full space-y-6"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <div className="ffcisjc w-full">
            <h1>New User Registration</h1>
            <h2 className="text-sm">
              Add new user to your organization on Attend QR.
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
                      disabled={form.formState.isSubmitting}
                      placeholder="Employee ID"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Reporting Person ID Field */}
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
                          {value
                            ? (() => {
                                const selectedUser = data1.searchUser.find(
                                  (user) => user.employeeId === value,
                                );
                                return selectedUser
                                  ? `${selectedUser.firstName}${selectedUser.middleName ? ` ${selectedUser.middleName}` : ""}${selectedUser.lastName ? ` ${selectedUser.lastName}` : ""} (${selectedUser.employeeId})`
                                  : "Select Employee";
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
                            {error1 ||
                            !data1?.searchUser ||
                            data1.searchUser.length === 0 ? (
                              <CommandEmpty>No Employee found.</CommandEmpty>
                            ) : (
                              <CommandGroup>
                                {data1.searchUser.map((user) => {
                                  // Create searchable string with name and employee ID
                                  const searchValue =
                                    `${user.firstName} ${user.middleName || ""} ${user.lastName || ""} ${user.employeeId}`.toLowerCase();

                                  return (
                                    <CommandItem
                                      key={user.employeeId}
                                      value={searchValue}
                                      onSelect={() => {
                                        const finalValue =
                                          value === user.employeeId
                                            ? ""
                                            : user.employeeId;

                                        setValue(finalValue);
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
                                          value === user.employeeId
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
                            ? `${field.value} - ${getAccessLevelName(
                                field.value,
                              )}`
                            : "Select Access Level"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from(
                          { length: currentUser?.accessLevel - 1 },
                          (_, index) => (
                            <SelectItem key={index + 1} value={index + 1}>
                              {`${index + 1} - ${getAccessLevelName(
                                index + 1,
                              )}`}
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
            {/* Password Field */}
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password*</FormLabel>
                  <FormControl>
                    <Input
                      disabled={form.formState.isSubmitting}
                      placeholder="Password"
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-end">
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="max-w-lg w-full"
              >
                Add New User
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
