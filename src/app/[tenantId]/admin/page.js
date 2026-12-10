import { Button } from "@/components/ui/button";
import Link from "next/link";

const AdminPage = () => {
  return (
    <div className="ficjc">
      <Button asChild>
        <Link href="/admin/dashboard">Go to Dashboard</Link>
      </Button>
    </div>
  );
};
export default AdminPage;
