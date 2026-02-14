"use client";

import { useAuth } from "@/contexts/auth-context";
import { signOut } from "@/lib/auth";
import { LoginButton } from "./login-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UserMenu() {
  const { user, loading, isGoogleUser } = useAuth();

  if (loading) return null;
  if (!isGoogleUser) return <LoginButton />;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Avatar className="h-8 w-8">
          <AvatarImage src={user?.photoURL || ""} />
          <AvatarFallback>
            {user?.displayName?.charAt(0) || "U"}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem className="font-medium">
          {user?.displayName}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => signOut()}>
          로그아웃
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
