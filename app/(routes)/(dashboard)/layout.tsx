import { Suspense } from "react";
import { redirect } from "next/navigation";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { RiLoader5Fill } from "@remixicon/react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/sidebar";
// import { auth } from "@clerk/nextjs/server"; // Comment out Clerk auth
import MainContent from "./_common/main-content";
import NoteDialog from "@/components/note-dialog/note-dialog";
import ClientOnly from "@/components/client-only"; // Import ClientOnly

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // const { userId } = auth(); // Comment out Clerk auth

  // if (!userId) {
  //   return redirect("/auth/sign-in");
  // }

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen">
          <RiLoader5Fill className="w-16 h-16 animate-spin text-primary" />
        </div>
      }
    >
      <ClientOnly> {/* Wrap client components with ClientOnly */}
      <NuqsAdapter>
        <SidebarProvider>
          {/* {App Sidebar} */}
          <AppSidebar />
          <SidebarInset className="relative overflow-x-hidden pt-0">
            <MainContent>{children}</MainContent>
            <NoteDialog />
          </SidebarInset>
        </SidebarProvider>
      </NuqsAdapter>
      </ClientOnly>
    </Suspense>
  );
}
