import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function WebLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = auth();

  if (userId) {
    return redirect("/home");
  }

  return <div>{children}</div>;
}
