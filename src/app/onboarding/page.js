"use client";

import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";

// Schema for form validation using Zod
const formSchema = z.object({
  name: z.string().min(1, "Name is required."),
  designation: z.string().min(1, "Designation is required."),
  employeeId: z.string().min(1, "Employee ID is required."),
});

export default function EmployeeForm() {
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      designation: "",
      employeeId: "",
    },
  });

  const onSubmit = (data) => {
    console.log("Form Submitted:", data);
  };

  return (
    <>
      <div className="ficjc">
        <main className="container px-4 grid grid-cols-1 lg:grid-cols-2 items-center justify-between lg:gap-24 mt-12 min-h-screen pb-36">
          <section className="space-y-6 flex flex-col items-center justify-center">
            <div className="flex flex-col items-center justify-center">
              <Image
                src="/icon.png"
                alt="Attend QR"
                width={65}
                height={65}
                className="mx-auto"
              />
              <h1 className="mt-4 uppercase">Attend QR</h1>
              <p className="mt-4 text-center text-sm text-muted-foreground">
                Fill in your personal details
              </p>
            </div>
            <Form {...form}>
              <form
                className="w-full max-w-md space-y-6"
                onSubmit={form.handleSubmit(onSubmit)}
              >
                {/* Name Field */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input
                          disabled={form.formState.isSubmitting}
                          placeholder="John Doe"
                          {...field}
                        />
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
                          placeholder="Software Engineer"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                          placeholder="EMP12345"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex items-center justify-center space-x-2">
                  <span className="text-center text-xs font-medium">
                    By clicking &apos;Agree&apos;, you agree to your{" "}
                    <Link
                      href="https://attendqr.in/privacy"
                      target="_blank"
                      className="underline underline-offset-2 decoration-primary/50 hover:decoration-primary"
                    >
                      Terms
                    </Link>{" "}
                    and have read our{" "}
                    <Link
                      href="https://attendqr.in/privacy"
                      target="_blank"
                      className="underline underline-offset-2 decoration-primary/50 hover:decoration-primary"
                    >
                      Privacy Policy.
                    </Link>{" "}
                  </span>
                </div>

                {/* Submit Button */}
                <div>
                  <Button type="submit" className="w-full">
                    Agree
                  </Button>
                </div>
              </form>
            </Form>
          </section>
          <aside className="hidden lg:flex flex-col items-center justify-center">
            <Image
              src="/svgs/illustration/onboarding.svg"
              alt="Onboarding"
              width={1138}
              height={559}
              className="mx-auto max-w-96"
            />
          </aside>
        </main>
      </div>
    </>
  );
}
