"use client";
import { Suspense } from "react";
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
import { useAuth } from "@/contexts/authContext";
import { redirect, useSearchParams } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { Loader, LockOpen } from "lucide-react";
import AteqrLoader from "@/components/Loader";

const authSchema = z.object({
  email: z.string().email("Invalid email address."),
  password: z.string().min(6, "Password must be at least 6 characters long."),
});

export default function LoginPage() {
  const params = useSearchParams();
  const { loading, login, currentUser } = useAuth(); // Assuming login is the function you want to call from the context

  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(authSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async ({ email, password }) => {
    try {
      await login(email, password);
      form.reset();
    } catch (error) {
      toast({
        title: "Oops",
        description: `${error?.message?.replace("Firebase: ", "")}`,
        variant: "destructive",
      });
    }
  };
  /*
  if (currentUser && !loading) {
    return redirect(
      params.get("continue")
        ? params.get("continue") === "attend"
          ? `${process.env.NODE_ENV === "development" ? "http" : "https"}://${
              process.env.NEXT_PUBLIC_BASE_DOMAIN
            }${process.env.NODE_ENV === "development" ? ":3000" : ""}${
              currentUser?.accessLevel > 1 ? "/admin" : ""
            }/dashboard`
          : params.get("continue")
        : `${process.env.NODE_ENV === "development" ? "http" : "https"}://${
            process.env.NEXT_PUBLIC_BASE_DOMAIN
          }${process.env.NODE_ENV === "development" ? ":3000" : ""}${
            currentUser?.accessLevel > 1 ? "/admin" : ""
          }/dashboard`
    );
  }
  */

  ///*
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
  //*/

  if (loading && !form.formState.isSubmitting) return <AteqrLoader />;

  return (
    <div className="ficjc">
      <main className="container px-4 grid grid-cols-1 lg:grid-cols-2 items-center justify-between lg:gap-24 mt-12 min-h-screen pb-36">
        <aside className="hidden lg:flex flex-col items-center justify-center">
          <Image
            src="/svgs/illustration/secure-authentication.svg"
            alt="Secure Authentication"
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
              Login to your Attend QR account.
            </p>
          </div>

          <Form {...form}>
            <form
              className="space-y-6 max-w-md w-full"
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

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input
                        disabled={loading || form.formState.isSubmitting}
                        placeholder="Password"
                        type="password"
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
                    <LockOpen />
                  )}
                  {loading || form.formState.isSubmitting
                    ? "Please wait..."
                    : "Login"}
                </Button>
              </div>
            </form>
          </Form>

          <Link
            href="/auth/get-password-reset-email"
            className="font-medium text-primary hover:text-foreground text-sm"
          >
            Forgot your password?
          </Link>
        </section>
      </main>
    </div>
  );
}
