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
import { Loader, Mail } from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useToast } from "@/hooks/use-toast";
import { redirect, useSearchParams } from "next/navigation";
import AteqrLoader from "@/components/Loader";

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address."),
});

export default function ForgotPassword() {
  const params = useSearchParams();
  const { getPasswordResetEmail, loading, currentUser } = useAuth();
  const { toast } = useToast();
  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data) => {
    try {
      // Call the function to send password reset email
      await getPasswordResetEmail(data?.email);
      form.reset();
      toast({
        title: "Email Sent",
        description:
          "Password reset link sent successfully. Please check your inbox.",
      });
    } catch (error) {
      if (error?.code === "auth/user-not-found") {
        toast({
          title: "Email Sent",
          description:
            "Password reset link sent successfully. Please check your inbox.",
        });
      } else
        toast({
          title: "Oops",
          description: `${error?.message?.replace("Firebase: ", "")}`,
          variant: "destructive",
        });
    }
  };

  if (currentUser && !loading) {
    return redirect(
      params.get("continue")
        ? params.get("continue") === "attend"
          ? `${process.env.NODE_ENV === "development" ? "http" : "https"}://${
              currentUser?.tenantId && `${currentUser?.tenantId}`
            }.${process.env.NEXT_PUBLIC_BASE_DOMAIN}${
              process.env.NODE_ENV === "development" ? ":3000" : ""
            }${currentUser?.accessLevel > 1 ? "/admin" : ""}/dashboard`
          : params.get("continue")
        : `${process.env.NODE_ENV === "development" ? "http" : "https"}://${
            currentUser?.tenantId && `${currentUser?.tenantId}`
          }.${process.env.NEXT_PUBLIC_BASE_DOMAIN}${
            process.env.NODE_ENV === "development" ? ":3000" : ""
          }${currentUser?.accessLevel > 1 ? "/admin" : ""}/dashboard`
    );
  }

  if (loading && !form.formState.isSubmitting) return <AteqrLoader />;

  return (
    <>
      <div className="ficjc">
        <main className="container px-4 grid grid-cols-1 lg:grid-cols-2 items-center justify-between lg:gap-24 mt-12 min-h-screen pb-36">
          <aside className="hidden lg:flex flex-col items-center justify-center">
            <Image
              src="/svgs/illustration/secure-authentication.svg"
              alt="Get Reset Password Link"
              width={1033}
              height={712}
              className="mx-auto max-w-96"
            />
          </aside>
          <section className="space-y-6 flex flex-col items-center justify-center">
            <div className="flex flex-col items-center justify-center">
              <Image
                src="/icon.png"
                alt="Attend QR"
                width={65}
                height={65}
                className="mx-auto shadow-sm rounded border"
              />
              <h1 className="mt-4 uppercase">Attend QR</h1>
              <p className="mt-4 text-center text-sm text-muted-foreground">
                Enter your email to get password reset link on your email
              </p>
            </div>
            <Form {...form}>
              <form
                className="w-full max-w-md space-y-6"
                onSubmit={form.handleSubmit(onSubmit)}
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          disabled={loading || form.formState.isSubmitting}
                          placeholder="email@example.com"
                          type="email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div>
                  <Button
                    disabled={loading || form.formState.isSubmitting}
                    type="submit"
                    className="w-full"
                  >
                    {loading || form.formState.isSubmitting ? (
                      <Loader className="animate-spin" />
                    ) : (
                      <Mail />
                    )}
                    {loading || form.formState.isSubmitting
                      ? "Please wait..."
                      : "Get Password Reset Email"}
                  </Button>
                </div>
              </form>
            </Form>
            <Link
              href="/auth/login"
              className="font-medium text-primary hover:text-foreground text-sm"
            >
              Back to Login
            </Link>
          </section>
        </main>
      </div>
    </>
  );
}
