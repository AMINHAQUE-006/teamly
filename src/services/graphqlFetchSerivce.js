export const graphqlFetch = async (query, authToken, variables = {}) => {
  
  // GraphqlQueryService
  const response = await fetch("/api/v1/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(authToken && { Authorization: `Bearer ${authToken}` }),
    },
    body: JSON.stringify({ query, variables }),
  });

  const json = await response.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
};