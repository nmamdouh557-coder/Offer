import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { 
  useListOffers, 
  useListBrands, 
  useGetOffersSummary, 
  useGetMe,
  useDeleteOffer,
  getGetOffersSummaryQueryKey,
  getListOffersQueryKey,
  getGetOffersByBrandQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Tag, Calendar, Pencil, Trash2, Plus, Percent, DollarSign } from "lucide-react";
import { format, isBefore, isAfter, startOfDay } from "date-fns";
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
import { Offer } from "@workspace/api-client-react";

export default function Offers() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [selectedBrand, setSelectedBrand] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [offerToDelete, setOfferToDelete] = useState<number | null>(null);

  const { data: authData } = useGetMe();
  const isAdmin = authData?.user?.role === "admin";

  const { data: offers = [], isLoading: isLoadingOffers } = useListOffers(
    selectedBrand ? { brandId: selectedBrand } : undefined
  );
  
  const { data: brands = [], isLoading: isLoadingBrands } = useListBrands();
  const { data: summary, isLoading: isLoadingSummary } = useGetOffersSummary();
  
  const deleteOffer = useDeleteOffer({
    mutation: {
      onSuccess: () => {
        toast.success("تم حذف العرض بنجاح");
        queryClient.invalidateQueries({ queryKey: getListOffersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOffersSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOffersByBrandQueryKey() });
        setOfferToDelete(null);
      },
      onError: () => {
        toast.error("حدث خطأ أثناء حذف العرض");
        setOfferToDelete(null);
      }
    }
  });

  const getStatusInfo = (offer: Offer) => {
    const now = startOfDay(new Date());
    const start = startOfDay(new Date(offer.startDate));
    const end = startOfDay(new Date(offer.endDate));

    if (isBefore(now, start)) {
      return { label: "قادم", variant: "secondary" as const, color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100" };
    } else if (isAfter(now, end)) {
      return { label: "منتهي", variant: "outline" as const, color: "bg-muted text-muted-foreground" };
    } else {
      return { label: "نشط", variant: "default" as const, color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100" };
    }
  };

  const filteredOffers = offers.filter(offer => 
    offer.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    offer.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    offer.brand.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 space-y-8">
        
        {/* Stats Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "إجمالي العروض", value: summary?.totalOffers, color: "text-foreground" },
            { label: "نشط", value: summary?.activeOffers, color: "text-emerald-600 dark:text-emerald-400" },
            { label: "قادم", value: summary?.upcomingOffers, color: "text-blue-600 dark:text-blue-400" },
            { label: "منتهي", value: summary?.expiredOffers, color: "text-muted-foreground" }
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

        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between sticky top-16 z-20 bg-background/95 backdrop-blur py-4 border-b -mx-4 px-4 lg:mx-0 lg:px-0 lg:border-none">
          <div className="flex-1 w-full flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
            <Button 
              variant={selectedBrand === null ? "default" : "outline"} 
              className="rounded-full shrink-0"
              onClick={() => setSelectedBrand(null)}
            >
              كل البراندات
            </Button>
            {isLoadingBrands ? (
              Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-10 w-24 rounded-full shrink-0" />)
            ) : (
              brands.map(brand => (
                <Button
                  key={brand.id}
                  variant={selectedBrand === brand.id ? "default" : "outline"}
                  className="rounded-full shrink-0"
                  onClick={() => setSelectedBrand(brand.id)}
                >
                  {brand.name}
                </Button>
              ))
            )}
          </div>
          <div className="w-full lg:w-72 flex items-center gap-2">
            <div className="relative w-full">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="ابحث عن عرض..." 
                className="pr-9 bg-card border-none shadow-sm"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            {isAdmin && (
              <Button onClick={() => setLocation("/admin/offers/new")} size="icon" className="shrink-0" title="إضافة عرض جديد">
                <Plus className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>

        {/* Offers Grid */}
        {isLoadingOffers ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <Card key={i} className="overflow-hidden border-none shadow-md">
                <Skeleton className="h-48 w-full rounded-none" />
                <CardContent className="p-6 space-y-4">
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                  <div className="flex gap-2 pt-4">
                    <Skeleton className="h-8 w-20 rounded-full" />
                    <Skeleton className="h-8 w-20 rounded-full" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="h-24 w-24 bg-muted rounded-full flex items-center justify-center mb-6">
              <Tag className="h-10 w-10 text-muted-foreground opacity-50" />
            </div>
            <h3 className="text-xl font-bold mb-2">لا توجد عروض</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              {searchQuery ? "لم يتم العثور على عروض تطابق بحثك. جرب كلمات مفتاحية أخرى." : "لا توجد عروض حالياً لهذا البراند. العروض الجديدة ستظهر هنا."}
            </p>
            {isAdmin && !searchQuery && (
              <Button onClick={() => setLocation("/admin/offers/new")}>
                <Plus className="h-4 w-4 ml-2" /> إضافة عرض جديد
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOffers.map(offer => {
              const status = getStatusInfo(offer);
              const isExpired = status.label === "منتهي";
              
              return (
                <Card key={offer.id} className={`overflow-hidden border-none shadow-md transition-all duration-300 hover-elevate ${isExpired ? 'opacity-75 grayscale-[0.3]' : ''}`}>
                  <div className="relative h-48 bg-muted overflow-hidden group">
                    {offer.imageUrl ? (
                      <img 
                        src={offer.imageUrl} 
                        alt={offer.title} 
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                        <Tag className="h-12 w-12 text-primary/30" />
                      </div>
                    )}
                    <div className="absolute top-4 right-4 flex flex-col gap-2 items-end">
                      <Badge className="bg-background/90 text-foreground backdrop-blur-sm border-none shadow-sm text-sm py-1 px-3">
                        {offer.brand.name}
                      </Badge>
                    </div>
                    <div className="absolute top-4 left-4">
                      <Badge className={`${status.color} border-none shadow-sm text-sm py-1 px-3`}>
                        {status.label}
                      </Badge>
                    </div>
                    
                    {isAdmin && (
                      <div className="absolute bottom-4 left-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full shadow-sm hover:bg-background" onClick={() => setLocation(`/admin/offers/${offer.id}/edit`)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="destructive" className="h-8 w-8 rounded-full shadow-sm" onClick={() => setOfferToDelete(offer.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  <CardContent className="p-6">
                    <h3 className="text-xl font-bold mb-2 line-clamp-1" title={offer.title}>{offer.title}</h3>
                    <p className="text-muted-foreground text-sm line-clamp-2 min-h-[40px] mb-4">
                      {offer.description}
                    </p>
                    
                    <div className="flex items-center gap-2 mb-4 bg-muted/50 p-3 rounded-lg">
                      <div className="h-10 w-10 bg-background rounded-md flex items-center justify-center text-primary shadow-sm">
                        {offer.discountType === "percentage" ? <Percent className="h-5 w-5" /> : <DollarSign className="h-5 w-5" />}
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-medium">قيمة الخصم</p>
                        <p className="text-xl font-bold text-foreground ltr" dir="ltr">
                          {offer.discountType === "percentage" ? `${offer.discountValue}%` : `${offer.discountValue} ر.س`}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-muted-foreground bg-card">
                      <Calendar className="h-4 w-4 shrink-0" />
                      <span className="ltr text-right" dir="ltr">
                        {format(new Date(offer.startDate), "MMM d, yyyy")}
                      </span>
                      <span>—</span>
                      <span className="ltr text-left" dir="ltr">
                        {format(new Date(offer.endDate), "MMM d, yyyy")}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <AlertDialog open={offerToDelete !== null} onOpenChange={(open) => !open && setOfferToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد من حذف هذا العرض؟</AlertDialogTitle>
            <AlertDialogDescription>
              هذا الإجراء لا يمكن التراجع عنه. سيتم حذف العرض نهائياً من قاعدة البيانات.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse sm:justify-start gap-2">
            <AlertDialogAction 
              onClick={() => offerToDelete && deleteOffer.mutate({ offerId: offerToDelete })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteOffer.isPending ? "جاري الحذف..." : "حذف العرض"}
            </AlertDialogAction>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
