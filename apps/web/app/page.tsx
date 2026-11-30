import { ListProductsQuery } from "@acme/shared";

export default function Home() {
  const listProductsQuery: ListProductsQuery = {
    limit: 1,
    page: 1,
    sort: "createdAt",
    search: "",
  };

  return <>{JSON.stringify(listProductsQuery)}</>;
}
