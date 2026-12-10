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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Import Shadcn UI Tabs
import { getAuthToken } from "@/utils/clientCookieManagement";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";

// Zod validation schema for employee deletion (email, phone, or employeeId)
const deleteEmployeeSchema = z
  .object({
    identifier: z.string().min(1, "Please enter an identifier."),
    provider: z.enum(["email", "phone", "employeeId"], {
      message: "Please select the provider.",
    }), // Deletion type
  })
  .superRefine((data, ctx) => {
    // Perform different validation based on the selected provider
    const { identifier, provider } = data;

    if (provider === "email") {
      // Validate email using regex
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(identifier)) {
        ctx.addIssue({
          path: ["identifier"],
          message: "Please enter a valid email address.",
          code: z.ZodIssueCode.custom,
        });
      }
    }

    if (provider === "phone") {
      // Validate phone number: 10-digit number (you can adjust this regex based on your needs)
      const phoneRegex = /^[0-9]{10}$/;
      if (!phoneRegex.test(identifier)) {
        ctx.addIssue({
          path: ["identifier"],
          message: "Please enter a valid 10-digit phone number.",
          code: z.ZodIssueCode.custom,
        });
      }
    }

    if (provider === "employeeId") {
      // Validate employee ID: minimum length (e.g., 4 characters)
      if (identifier.length < 4) {
        ctx.addIssue({
          path: ["identifier"],
          message: "Employee ID must be at least 4 characters long.",
          code: z.ZodIssueCode.custom,
        });
      }
    }
  });

export default function EmployeeDeleteForm() {
  const router = useRouter();
  const authToken = getAuthToken();
  const { toast } = useToast();
  const form = useForm({
    resolver: zodResolver(deleteEmployeeSchema),
    defaultValues: {
      identifier: "",
      provider: "employeeId",
    },
  });

  const onSubmit = async (data) => {
    router.push(`/admin/dashboard/users/update/${data?.identifier}`);
    /*
    const provider = form.watch("provider"); // Get the selected provider

    const formattedData = {
      ...data,
      ...(provider === "phone" && { identifier: `+91${data.identifier}` }),
    };

    try {
      const response = await fetch("/api/v0/admin/users", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(formattedData),
      });

      const result = await response.json(); // Always attempt to parse JSON

      // Check if the response is OK (status 2xx)
      if (!response.ok) {
        throw new Error(
          result.error || "An error occurred while deleting the user."
        );
      }
      form.reset();
      toast({
        title: "Yey",
        description: "User deleted successfully!",
      });
    } catch (error) {
      toast({
        title: "Oops",
        description: `${error?.message?.replace("Firebase: ", "")}`,
        variant: "destructive",
      });
    }
      */
  };

  return (
    <div className="container px-4 flex justify-center items-center min-h-screen w-full gap-6">
      <Form {...form}>
        <form
          className="space-y-6 max-w-md w-full"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <div className="ffcisjs">
            <h1>Update User Details</h1>
            <h2 className="text-sm">
              Update the user details of a user on Attend QR.
            </h2>
          </div>

          {/* Tabs for Deletion Type */}
          <FormField
            control={form.control}
            name="provider"
            render={({ field }) => (
              <FormItem>
                <FormLabel>How would you like to fetch the user?</FormLabel>
                <FormControl>
                  <Tabs
                    defaultValue="employeeId"
                    onValueChange={field.onChange}
                  >
                    <TabsList className="grid w-full grid-cols-1">
                      {/* <TabsTrigger value="email">Email</TabsTrigger>
                      <TabsTrigger value="phone">Phone Number</TabsTrigger> */}
                      <TabsTrigger value="employeeId">Employee ID</TabsTrigger>
                    </TabsList>
                    {/* <TabsContent value="email">
                      <FormMessage />
                    </TabsContent>
                    <TabsContent value="phone">
                      <FormMessage />
                    </TabsContent> */}
                    <TabsContent value="employeeId">
                      <FormMessage />
                    </TabsContent>
                  </Tabs>
                </FormControl>
              </FormItem>
            )}
          />

          {/* Identifier Field */}
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Enter {form.watch("provider")}</FormLabel>
                <FormControl>
                  <Input
                    disabled={form.formState.isSubmitting}
                    placeholder={
                      form.watch("provider") === "email"
                        ? "email@example.com"
                        : form.watch("provider") === "phone"
                        ? "98XX43XX87"
                        : "Employee ID"
                    }
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Submit Button */}
          <div>
            <Button
              type="submit"
              className="w-full"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting
                ? "Please wait... "
                : "Update User Details"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
