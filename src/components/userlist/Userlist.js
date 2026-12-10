"use client";

import React, { useState, useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import UserCard from "@/components/UserCard";

export default function UserListPage({ users, pagination }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const debounceRef = useRef(null);

  const sortOrder = searchParams.get("sortOrder") || "desc";

  const navigate = (params) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()));
    Object.entries(params).forEach(([k, v]) => {
      if (v === "" || v == null) current.delete(k);
      else current.set(k, String(v));
    });
    router.push(`${pathname}?${current.toString()}`);
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      navigate({ search: val, page: 1 });
    }, 400);
  };

  const handleSortOrder = (order) => {
    navigate({ sortOrder: order, page: 1 });
  };

  const handlePage = (p) => navigate({ page: p });

  return (
    <div className="container px-4 py-12 min-h-screen w-full space-y-6">
      <div className="ffcisjc w-full">
        <h1>All User Profiles</h1>
        <h2 className="text-sm">
          You can manage these users of your organization.
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={handleSearchChange}
          placeholder="Search by name or employee ID..."
          className="border rounded px-3 py-2 text-sm flex-1 min-w-50 max-w-sm"
        />

        <div className="flex items-center gap-1 border rounded overflow-hidden">
          <button
            onClick={() => handleSortOrder("desc")}
            className={`px-3 py-2 text-sm transition-colors ${
              sortOrder === "desc"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            Newest First
          </button>
          <button
            onClick={() => handleSortOrder("asc")}
            className={`px-3 py-2 text-sm transition-colors ${
              sortOrder === "asc"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            Oldest First
          </button>
        </div>

        {pagination && (
          <span className="text-xs text-muted-foreground ml-auto">
            {pagination.total} user{pagination.total !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="ffwicjc gap-y-12 gap-x-6 pt-12">
        {users.length > 0 ? (
          users.map((employee) => (
            <UserCard
              key={employee._id}
              employee={employee}
              showAdminOptions={true}
              adminOptions={{
                editPath: `/admin/dashboard/users/update/${employee.employeeId}`,
              }}
            />
          ))
        ) : (
          <p className="text-center text-muted-foreground">No users found.</p>
        )}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-8 flex-wrap">
          <button
            onClick={() => handlePage(1)}
            disabled={!pagination.hasPrevPage}
            className="px-3 py-1 text-sm border rounded disabled:opacity-40"
          >
            «
          </button>
          <button
            onClick={() => handlePage(pagination.page - 1)}
            disabled={!pagination.hasPrevPage}
            className="px-3 py-1 text-sm border rounded disabled:opacity-40"
          >
            ‹
          </button>

          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
            .filter(
              (p) =>
                p === 1 ||
                p === pagination.totalPages ||
                Math.abs(p - pagination.page) <= 2,
            )
            .reduce((acc, p, idx, arr) => {
              if (idx > 0 && p - arr[idx - 1] > 1) acc.push("...");
              acc.push(p);
              return acc;
            }, [])
            .map((p, idx) =>
              p === "..." ? (
                <span
                  key={`e-${idx}`}
                  className="px-2 text-sm text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <button
                  key={p}
                  onClick={() => handlePage(p)}
                  className={`px-3 py-1 text-sm border rounded ${
                    p === pagination.page
                      ? "bg-primary text-primary-foreground"
                      : ""
                  }`}
                >
                  {p}
                </button>
              ),
            )}

          <button
            onClick={() => handlePage(pagination.page + 1)}
            disabled={!pagination.hasNextPage}
            className="px-3 py-1 text-sm border rounded disabled:opacity-40"
          >
            ›
          </button>
          <button
            onClick={() => handlePage(pagination.totalPages)}
            disabled={!pagination.hasNextPage}
            className="px-3 py-1 text-sm border rounded disabled:opacity-40"
          >
            »
          </button>

          <span className="text-xs text-muted-foreground ml-2">
            Page {pagination.page} of {pagination.totalPages}
          </span>
        </div>
      )}
    </div>
  );
}
