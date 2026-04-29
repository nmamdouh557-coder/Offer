import { useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import {
  useGetMe,
  useListUsers,
  useCreateUser,
  useDeleteUser,
  getListUsersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertTriangle, Trash2, UserPlus, Loader2, ShieldCheck, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

type Role = "admin" | "employee";

export default function Users() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: authData, isLoading: isLoadingAuth } = useGetMe();
  const me = authData?.user;
  const isAdmin = me?.role === "admin";

  const { data: users = [], isLoading: isLoadingUsers } = useListUsers({
    query: { enabled: isAdmin, queryKey: getListUsersQueryKey() },
  });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [role, setRole] = useState<Role>("employee");
  const [userToDelete, setUserToDelete] = useState<string | null>(null);

  const createUser = useCreateUser({
    mutation: {
      onSuccess: () => {
        toast.success("User created successfully");
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        setUsername("");
        setPassword("");
        setFirstName("");
        setRole("employee");
      },
      onError: (err: unknown) => {
        const e = err as { response?: { data?: { error?: string } }; message?: string };
        toast.error(e?.response?.data?.error || e?.message || "Failed to create user");
      },
    },
  });

  const deleteUser = useDeleteUser({
    mutation: {
      onSuccess: () => {
        toast.success("User deleted");
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        setUserToDelete(null);
      },
      onError: (err: unknown) => {
        const e = err as { response?: { data?: { error?: string } }; message?: string };
        toast.error(e?.response?.data?.error || e?.message || "Failed to delete user");
        setUserToDelete(null);
      },
    },
  });

  if (isLoadingAuth) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center p-8">
          <Skeleton className="h-64 w-full max-w-2xl" />
        </div>
      </Layout>
    );
  }

  if (!isAdmin) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center p-8">
          <Card className="w-full max-w-md border-none shadow-xl text-center p-8">
            <div className="h-20 w-20 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Access denied</h2>
            <p className="text-muted-foreground mb-8">
              User management is reserved for administrators.
            </p>
            <Button onClick={() => setLocation("/offers")} size="lg" className="w-full">
              Back to offers
            </Button>
          </Card>
        </div>
      </Layout>
    );
  }

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error("Username and password are required");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    createUser.mutate({
      data: {
        username: username.trim(),
        password,
        firstName: firstName.trim() || null,
        role,
      },
    });
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 space-y-8 max-w-6xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Team & Users</h1>
            <p className="text-muted-foreground mt-1">
              Create employee accounts and manage who can access the system.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Create user form */}
          <Card className="lg:col-span-1 border-none shadow-md h-fit">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />
                Add new user
              </CardTitle>
              <CardDescription>
                Employees have read-only access. Admins can manage offers and users.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4" data-testid="form-create-user">
                <div className="space-y-2">
                  <Label htmlFor="new-username" className="text-xs font-bold tracking-wider uppercase text-muted-foreground">
                    Username
                  </Label>
                  <Input
                    id="new-username"
                    type="text"
                    placeholder="e.g. jane.doe"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="off"
                    className="h-11"
                    disabled={createUser.isPending}
                    data-testid="input-new-username"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-password" className="text-xs font-bold tracking-wider uppercase text-muted-foreground">
                    Password
                  </Label>
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    className="h-11"
                    disabled={createUser.isPending}
                    data-testid="input-new-password"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-firstname" className="text-xs font-bold tracking-wider uppercase text-muted-foreground">
                    Display name <span className="text-muted-foreground/60 normal-case font-normal">(optional)</span>
                  </Label>
                  <Input
                    id="new-firstname"
                    type="text"
                    placeholder="e.g. Jane"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-11"
                    disabled={createUser.isPending}
                    data-testid="input-new-firstname"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold tracking-wider uppercase text-muted-foreground">
                    Role
                  </Label>
                  <Select value={role} onValueChange={(v) => setRole(v as Role)} disabled={createUser.isPending}>
                    <SelectTrigger className="h-11" data-testid="select-new-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employee">Employee — read-only</SelectItem>
                      <SelectItem value="admin">Admin — full access</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 font-bold"
                  disabled={createUser.isPending}
                  data-testid="button-create-user"
                >
                  {createUser.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <UserPlus className="mr-2 h-4 w-4" /> Create user
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Users table */}
          <Card className="lg:col-span-2 border-none shadow-md">
            <CardHeader>
              <CardTitle>All users</CardTitle>
              <CardDescription>
                {users.length} {users.length === 1 ? "user" : "users"} in total
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingUsers ? (
                <div className="space-y-3">
                  {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead className="text-right w-20">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((u) => {
                        const isMe = u.id === me?.id;
                        const isUserAdmin = u.role === "admin";
                        return (
                          <TableRow key={u.id} data-testid={`row-user-${u.id}`}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-sm ${isUserAdmin ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                                  {(u.firstName?.[0] || u.email?.[0] || "U").toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-medium">
                                    {u.firstName || u.email?.split("@")[0]}
                                    {isMe && <span className="text-xs text-muted-foreground font-normal ml-2">(you)</span>}
                                  </div>
                                  <div className="text-xs text-muted-foreground">{u.email}</div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="secondary"
                                className={isUserAdmin ? "bg-primary/10 text-primary hover:bg-primary/10" : ""}
                              >
                                {isUserAdmin ? (
                                  <><ShieldCheck className="h-3 w-3 mr-1" /> Admin</>
                                ) : (
                                  <><UserIcon className="h-3 w-3 mr-1" /> Employee</>
                                )}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="icon"
                                variant="ghost"
                                disabled={isMe}
                                title={isMe ? "You can't delete your own account" : "Delete user"}
                                className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-30"
                                onClick={() => setUserToDelete(u.id)}
                                data-testid={`button-delete-user-${u.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {users.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                            No users yet.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={userToDelete !== null} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this user?</AlertDialogTitle>
            <AlertDialogDescription>
              This action can't be undone. The user will lose access to the system immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => userToDelete && deleteUser.mutate({ userId: userToDelete })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteUser.isPending ? "Deleting..." : "Delete user"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
