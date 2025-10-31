"use client";
import {
  RiScanLine,
  RiChatAiLine,
  RiBankCard2Line,
  RiSettings3Line,
} from "@remixicon/react";
import React, { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarTrigger,
} from "../ui/sidebar";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Logo from "../logo";
import NavUser from "./nav-user";
import NavMenu from "./nav-menu";
import NavNotes from "./nav-notes";
import { useUser, useClerk } from "@clerk/nextjs"; // Import Clerk hooks

const navMenu = [
  {
    title: "Home",
    url: "/home",
    icon: RiScanLine,
  },
  {
    title: "AI Chat",
    url: "/chat",
    icon: RiChatAiLine,
  },
  {
    title: "Billing",
    url: "/billing",
    icon: RiBankCard2Line,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: RiSettings3Line,
  },
];

const AppSidebar = ({ ...props }: React.ComponentProps<typeof Sidebar>) => {
  const router = useRouter();
  const { user, isLoaded, isSignedIn } = useUser(); // Get user from Clerk
  const { signOut } = useClerk(); // Get signOut function from Clerk
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false);

  const handleLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut(() => router.push("/auth/sign-in")); // Clerk's signOut
    } catch (error: any) {
      toast.error(error.message);
          setIsSigningOut(false);
    }
  };

  return (
    <Sidebar {...props} className="z-[99]">
      <SidebarHeader>
        <div className="w-full flex items-center justify-between">
          <Logo url="/home" />
          <SidebarTrigger className="-ms-4" />
        </div>
        <hr className="border-border mx-2 -mt-px" />
        {/* {Search Button} */}
      </SidebarHeader>
      <SidebarContent className="px-2 pt-2 overflow-x-hidden">
        <NavMenu items={navMenu} />
        <NavNotes />
      </SidebarContent>
      <SidebarFooter>
        <hr className="border-border mx-2 -mt-px" />
        <NavUser
          isLoading={!isLoaded || !isSignedIn} // Adjust loading state for Clerk
          user={{
            name: user?.fullName || user?.firstName || "", // Use Clerk's user name
            email: user?.emailAddresses?.[0]?.emailAddress || "", // Use Clerk's primary email
          }}
          isSigningOut={isSigningOut}
          onSignOut={handleLogout}
        />
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
