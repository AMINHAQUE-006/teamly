import tenants from "@/config/tenants"; // Import tenants data

// Utility function to get tenant based on tenantId
const getTenantById = (tenantId) => {
  // Check if the tenantId exists in the tenants object
  const tenant = Object.values(tenants).find(
    (tenant) => tenant.tenantId === tenantId
  );

  // Return the tenant object if found, or throw an error if not found
  if (tenant) {
    return tenant;
  } else {
    // throw new Error(`Tenant with ID ${tenantId} not found.`);
    throw new Error(`NoTenant ID ${tenantId}`);
  }
};

export default getTenantById;
