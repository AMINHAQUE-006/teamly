import LoginPage from "@/app/auth/login/page";

const page = () => {
  return <LoginPage />;
};
export default page;

/*
import Nav from "@/components/basic/Nav";
import { Button } from "@/components/ui/button";
import { House, ScanLine } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";


export default function Home() {
  redirect("/auth/login");


  return (
    <>
      <Nav />
      <main className="min-h-screen pb-64 ffcicjc">
        <section className="container ffcijcjc px-4 mt-12">
          <h1 className="uppercase text-center">Attend QR</h1>
          <h2 className="text-center text-muted-foreground text-sm md:text-base">
            Just Scan & Attend
          </h2>
        </section>
        <section className="mt-6 ffwicjc gap-4">
          <Link href={"/auth/login"} passHref>
            <Button variant="outline">
              <House /> Dashboard
            </Button>
          </Link>
          <Link href={"/auth/login?continue=attend"} passHref>
            <Button>
              <ScanLine /> Scan & Attend
            </Button>
          </Link>
        </section>
      </main>
    </>
  );
}
*/
