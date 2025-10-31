import { redirect } from "next/navigation";
// import { auth } from "@clerk/nextjs/server"; // Comment out Clerk auth

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  redirect("/home");
  // const { userId } = auth(); // Comment out Clerk auth

  // if (userId) {
  //   return redirect("/home");
  // }
  return <>{children}</>;
}
