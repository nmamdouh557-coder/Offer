import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useGetMe } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LogOut, Tags, Users as UsersIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const { data: authData, isLoading } = useGetMe();

  const user = authData?.user;
  const isAdmin = user?.role === "admin";

  return (
    <div className="min-h-screen bg-background flex flex-col text-foreground font-sans">
      <header className="sticky top-0 z-30 w-full border-b bg-card/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/offers" className="flex items-center gap-2 text-primary font-bold text-xl hover-elevate px-2 py-1 rounded-md">
              <Tags className="h-6 w-6" />
              <span>Offers Manager</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/offers"
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.startsWith("/offers") && !location.startsWith("/admin")
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                }`}
              >
                Offers
              </Link>
              {isAdmin && (
                <>
                  <Link
                    href="/admin"
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      location === "/admin" || location.startsWith("/admin/offers")
                        ? "bg-secondary text-secondary-foreground"
                        : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                    }`}
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/admin/users"
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
                      location.startsWith("/admin/users")
                        ? "bg-secondary text-secondary-foreground"
                        : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                    }`}
                  >
                    <UsersIcon className="h-4 w-4" />
                    Users
                  </Link>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {isLoading ? (
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="hidden sm:block space-y-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ) : user ? (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
                    <AvatarImage src={user.profileImageUrl || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                      {user.firstName?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:flex flex-col items-start">
                    <span className="text-sm font-bold leading-none">
                      {user.firstName || user.email?.split("@")[0]}
                    </span>
                    <span className="text-xs text-muted-foreground font-medium flex items-center gap-1 mt-1">
                      <span className={`w-2 h-2 rounded-full ${isAdmin ? "bg-primary" : "bg-muted-foreground"}`} />
                      {isAdmin ? "Admin" : "Employee"}
                    </span>
                  </div>
                </div>
                <div className="w-px h-8 bg-border hidden sm:block"></div>
                <Button variant="ghost" size="icon" onClick={() => { void logout(); }} title="Sign out" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                  <LogOut className="h-5 w-5" />
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </header>
      <main className="flex-1 flex flex-col">
        {children}
      </main>
    </div>
  );
}
