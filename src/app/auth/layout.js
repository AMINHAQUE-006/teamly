import Nav from "@/components/basic/Nav";

export default function Layout({ children }) {
  return (
    <main>
      <Nav />
      {children}
    </main>
  );
}
