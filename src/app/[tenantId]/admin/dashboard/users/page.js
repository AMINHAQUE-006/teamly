import { cookies } from "next/headers";
import { AUTH_TOKEN_COOKIE_KEY } from "@/utils/constants";
import UserListPage from "@/components/userlist/Userlist";

async function fetchUsers({ search = "", page = 1, sortOrder = "desc" } = {}) {
  const cookieStore = await cookies();
  const authToken = cookieStore.get(AUTH_TOKEN_COOKIE_KEY)?.value;

  if (!authToken) return { users: [], pagination: null };

  const query = new URLSearchParams({
    ...(search && { search }),
    sortOrder,
    page,
    limit: 12,
  }).toString();

  try {
    const res = await fetch(
      `${process.env.BASE_URL}/api/v0/admin/users?${query}`,
      {
        method: "GET",
        cache: "no-store",
        headers: { Authorization: `Bearer ${authToken}` },
      },
    );

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to fetch users");

    return { users: data.users || [], pagination: data.pagination || null };
  } catch (error) {
    console.error("Error fetching users:", error);
    return { users: [], pagination: null };
  }
}

export default async function UserList({ searchParams }) {
  const resolvedParams = await searchParams;
  const search = resolvedParams?.search || "";
  const page = parseInt(resolvedParams?.page || "1", 10);
  const sortOrder = resolvedParams?.sortOrder || "desc";

  const { users, pagination } = await fetchUsers({ search, page, sortOrder });

  return <UserListPage users={users} pagination={pagination} />;
}
