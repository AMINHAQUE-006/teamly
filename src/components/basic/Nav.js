import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { House, ScanLine } from "lucide-react";
const Nav = () => {
  return (
    <>
      <header className="bg-background text-foreground sticky top-0 z-50 flex items-center justify-center border-b text-sm">
        <nav className="container px-4">
          <div className="flex justify-between items-center">
            <Link href="/">
              <Image
                src="/icon.png"
                height={65}
                width={65}
                priority
                alt="Attend QR"
                className="object-contain rounded-md"
              />
            </Link>
            <div className="flex items-center gap-4">
              {/* <Link
                href="/auth/signup"
                className="font-medium hover:underline underline-offset-4"
              >
                Sign up
              </Link> */}

              <Link href={"/auth/login"} passHref>
                <Button variant="outline">
                  <House />
                </Button>
              </Link>
              <Link href={"/auth/login?continue=attend"} passHref>
                <Button>
                  <ScanLine /> Scan
                </Button>
              </Link>
            </div>
          </div>
        </nav>
      </header>
    </>
  );
};
export default Nav;
