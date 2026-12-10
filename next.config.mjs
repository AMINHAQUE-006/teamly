/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const tenants = process.env.NEXT_PUBLIC_TENANTS?.split(",");
    const baseDomain = process.env.NEXT_PUBLIC_BASE_DOMAIN;

    // Return rewrite rules for each tenant subdomain
    return tenants?.map((tenant) => ({
      source: "/:path*", // Match all paths
      has: [
        {
          type: "host",
          value: `${tenant}.${baseDomain}`, // Match specific tenant subdomain, e.g., indiminds.localhost
        },
      ],
      destination: `/${tenant}/:path*`, // Rewrite to tenant-specific path, e.g., /indiminds/:path*
    }));
  },
};

export default nextConfig;
