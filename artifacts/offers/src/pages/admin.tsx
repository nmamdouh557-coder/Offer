import { Layout } from "@/components/layout";
import { useGetMe, useGetOffersSummary, useGetOffersByBrand, useListOffers, useDeleteOffer, getListOffersQueryKey, getGetOffersSummaryQueryKey, getGetOffersByBrandQueryKey, Offer } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, AlertTriangle, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format, isBefore, isAfter, startOfDay } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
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

export default function Admin() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [offerToDelete, setOfferToDelete] = useState<number | null>(null);

  const { data: authData, isLoading: isLoadingAuth } = useGetMe();
  const isAdmin = authData?.user?.role === "admin";

  const { data: summary, isLoading: isLoadingSummary } = useGetOffersSummary({ query: { enabled: isAdmin, queryKey: getGetOffersSummaryQueryKey() } });
  const { data: brandStats, isLoading: isLoadingBrandStats } = useGetOffersByBrand({ query: { enabled: isAdmin, queryKey: getGetOffersByBrandQueryKey() } });
  const { data: offers = [], isLoading: isLoadingOffers } = useListOffers(undefined, { query: { enabled: isAdmin, queryKey: getListOffersQueryKey() } });

  const deleteOffer = useDeleteOffer({
    mutation: {
      onSuccess: () => {
        toast.success("Offer deleted successfully");
        queryClient.invalidateQueries({ queryKey: getListOffersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOffersSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOffersByBrandQueryKey() });
        setOfferToDelete(null);
      },
      onError: () => {
        toast.error("Failed to delete the offer");
        setOfferToDelete(null);
      }
    }
  });

  const getStatusInfo = (offer: Offer) => {
    const now = startOfDay(new Date());
    const start = startOfDay(new Date(offer.startDate));
    const end = startOfDay(new Date(offer.endDate));

    if (isBefore(now, start)) {
      return { label: "Upcoming", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100" };
    } else if (isAfter(now, end)) {
      return { label: "Expired", color: "bg-muted text-muted-foreground" };
    } else {
      return { label: "Active", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100" };
    }
  };

  if (isLoadingAuth) {
    return <Layout><div className="flex-1 flex items-center justify-center p-8"><Skeleton className="h-64 w-full max-w-2xl" /></div></Layout>;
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
            <p className="text-muted-foreground mb-8">The dashboard is reserved for administrators. You don't have permission to view this page.</p>
            <Button onClick={() => setLocation("/offers")} size="lg" className="w-full">
              Back to offers
            </Button>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 space-y-8">

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Overview and management for every promotional offer</p>
          </div>
          <Button onClick={() => setLocation("/admin/offers/new")} size="lg" className="shadow-md">
            <Plus className="h-5 w-5 mr-2" /> Add new offer
          </Button>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: "Total offers", value: summary?.totalOffers, color: "text-foreground" },
            { label: "Active", value: summary?.activeOffers, color: "text-emerald-600 dark:text-emerald-400" },
            { label: "Upcoming", value: summary?.upcomingOffers, color: "text-blue-600 dark:text-blue-400" },
            { label: "Expired", value: summary?.expiredOffers, color: "text-muted-foreground" },
            { label: "Brands", value: summary?.totalBrands, color: "text-primary" }
          ].map((stat, i) => (
            <Card key={i} className="border-none shadow-sm bg-card hover-elevate">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center justify-center text-center">
                <p className="text-sm font-medium text-muted-foreground mb-1">{stat.label}</p>
                {isLoadingSummary ? (
                  <Skeleton className="h-8 w-12 mt-1" />
                ) : (
                  <p className={`text-3xl font-bold ${stat.color}`}>{stat.value || 0}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Brands Breakdown */}
          <Card className="lg:col-span-1 border-none shadow-md">
            <CardHeader>
              <CardTitle>Brand breakdown</CardTitle>
              <CardDescription>Offers grouped by brand</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingBrandStats ? (
                <div className="space-y-4">
                  {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Brand</TableHead>
                        <TableHead className="text-center">Total</TableHead>
                        <TableHead className="text-center">Active</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {brandStats?.map((stat) => (
                        <TableRow key={stat.brandId}>
                          <TableCell className="font-medium">{stat.brandName}</TableCell>
                          <TableCell className="text-center">{stat.count}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant="secondary" className={stat.activeCount > 0 ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100" : ""}>
                              {stat.activeCount}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* All Offers Table */}
          <Card className="lg:col-span-2 border-none shadow-md">
            <CardHeader>
              <CardTitle>All offers</CardTitle>
              <CardDescription>Manage and edit every offer in the system</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingOffers ? (
                <div className="space-y-4">
                  {Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Offer</TableHead>
                        <TableHead className="hidden sm:table-cell">Brand</TableHead>
                        <TableHead>Discount</TableHead>
                        <TableHead className="text-center hidden md:table-cell">Status</TableHead>
                        <TableHead className="text-center hidden lg:table-cell">Dates</TableHead>
                        <TableHead className="text-center w-24">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {offers.map((offer) => {
                        const status = getStatusInfo(offer);
                        return (
                          <TableRow key={offer.id}>
                            <TableCell className="font-medium max-w-[200px] truncate" title={offer.title}>
                              {offer.title}
                            </TableCell>
                            <TableCell className="hidden sm:table-cell text-muted-foreground">
                              {offer.brand.name}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1 w-fit">
                                <span className="font-bold">{offer.discountValue}</span>
                                {offer.discountType === "percentage" ? <span>%</span> : <span className="text-xs">USD</span>}
                              </div>
                            </TableCell>
                            <TableCell className="text-center hidden md:table-cell">
                              <Badge className={`${status.color} border-none shadow-none text-xs py-0.5`}>
                                {status.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center hidden lg:table-cell text-xs text-muted-foreground">
                              {format(new Date(offer.startDate), "MM/dd")} - {format(new Date(offer.endDate), "MM/dd")}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => setLocation(`/admin/offers/${offer.id}/edit`)}>
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => setOfferToDelete(offer.id)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {offers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                            No offers yet.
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

      <AlertDialog open={offerToDelete !== null} onOpenChange={(open) => !open && setOfferToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this offer?</AlertDialogTitle>
            <AlertDialogDescription>
              This action can't be undone. The offer will be permanently removed from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => offerToDelete && deleteOffer.mutate({ offerId: offerToDelete })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteOffer.isPending ? "Deleting..." : "Delete offer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
