import { Layout } from "@/components/layout";
import { useGetMe, useGetOffer, useCreateOffer, useUpdateOffer, useListBrands, getListOffersQueryKey, getGetOffersSummaryQueryKey, getGetOffersByBrandQueryKey, getGetOfferQueryKey } from "@workspace/api-client-react";
import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, ArrowRight, Save, Image as ImageIcon, CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

const offerSchema = z.object({
  brandId: z.coerce.number({ required_error: "يرجى اختيار البراند" }).min(1, "يرجى اختيار البراند"),
  title: z.string().min(3, "العنوان يجب أن يكون 3 أحرف على الأقل").max(100, "العنوان طويل جداً"),
  description: z.string().min(10, "الوصف يجب أن يكون 10 أحرف على الأقل").max(500, "الوصف طويل جداً"),
  discountType: z.enum(["percentage", "amount"], { required_error: "يرجى اختيار نوع الخصم" }),
  discountValue: z.coerce.number({ required_error: "يرجى إدخال قيمة الخصم" }).min(1, "القيمة يجب أن تكون أكبر من 0"),
  startDate: z.date({ required_error: "يرجى اختيار تاريخ البداية" }),
  endDate: z.date({ required_error: "يرجى اختيار تاريخ النهاية" }),
  imageUrl: z.string().url("رابط الصورة غير صالح").optional().or(z.literal("").transform(() => undefined)),
}).refine(data => data.endDate >= data.startDate, {
  message: "تاريخ النهاية يجب أن يكون بعد أو يساوي تاريخ البداية",
  path: ["endDate"]
});

type OfferFormValues = z.infer<typeof offerSchema>;

export default function OfferForm() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const isEditing = !!params.id && params.id !== "new";
  const offerId = isEditing ? parseInt(params.id as string) : undefined;
  const queryClient = useQueryClient();

  const { data: authData, isLoading: isLoadingAuth } = useGetMe();
  const isAdmin = authData?.user?.role === "admin";

  const { data: brands = [], isLoading: isLoadingBrands } = useListBrands({ query: { enabled: isAdmin, queryKey: ["listBrands"] } });
  const { data: offerData, isLoading: isLoadingOffer } = useGetOffer(offerId!, { 
    query: { enabled: isEditing && !!offerId && isAdmin, queryKey: getGetOfferQueryKey(offerId!) } 
  });

  const createOffer = useCreateOffer({
    mutation: {
      onSuccess: () => {
        toast.success("تم إنشاء العرض بنجاح");
        queryClient.invalidateQueries({ queryKey: getListOffersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOffersSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOffersByBrandQueryKey() });
        setLocation("/admin");
      },
      onError: (err) => {
        toast.error("حدث خطأ أثناء حفظ العرض");
        console.error(err);
      }
    }
  });

  const updateOffer = useUpdateOffer({
    mutation: {
      onSuccess: () => {
        toast.success("تم تحديث العرض بنجاح");
        queryClient.invalidateQueries({ queryKey: getListOffersQueryKey() });
        if (offerId) queryClient.invalidateQueries({ queryKey: getGetOfferQueryKey(offerId) });
        queryClient.invalidateQueries({ queryKey: getGetOffersSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOffersByBrandQueryKey() });
        setLocation("/admin");
      },
      onError: (err) => {
        toast.error("حدث خطأ أثناء تحديث العرض");
        console.error(err);
      }
    }
  });

  const form = useForm<OfferFormValues>({
    resolver: zodResolver(offerSchema),
    defaultValues: {
      title: "",
      description: "",
      discountType: "percentage",
      discountValue: undefined,
      imageUrl: "",
    }
  });

  useEffect(() => {
    if (offerData && isEditing) {
      form.reset({
        brandId: offerData.brandId,
        title: offerData.title,
        description: offerData.description,
        discountType: offerData.discountType,
        discountValue: offerData.discountValue,
        startDate: new Date(offerData.startDate),
        endDate: new Date(offerData.endDate),
        imageUrl: offerData.imageUrl || "",
      });
    }
  }, [offerData, isEditing, form]);

  const onSubmit = (data: OfferFormValues) => {
    if (isEditing && offerId) {
      updateOffer.mutate({
        offerId,
        data: {
          brandId: data.brandId,
          title: data.title,
          description: data.description,
          discountType: data.discountType,
          discountValue: data.discountValue,
          startDate: data.startDate.toISOString(),
          endDate: data.endDate.toISOString(),
          imageUrl: data.imageUrl || null,
        }
      });
    } else {
      createOffer.mutate({
        data: {
          brandId: data.brandId,
          title: data.title,
          description: data.description,
          discountType: data.discountType,
          discountValue: data.discountValue,
          startDate: data.startDate.toISOString(),
          endDate: data.endDate.toISOString(),
          imageUrl: data.imageUrl || null,
        }
      });
    }
  };

  if (isLoadingAuth) {
    return <Layout><div className="flex-1 flex items-center justify-center p-8"><Skeleton className="h-96 w-full max-w-3xl" /></div></Layout>;
  }

  if (!isAdmin) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center p-8">
          <Card className="w-full max-w-md border-none shadow-xl text-center p-8">
            <div className="h-20 w-20 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-bold mb-2">غير مصرح</h2>
            <p className="text-muted-foreground mb-8">ليس لديك الصلاحيات الكافية.</p>
            <Button onClick={() => setLocation("/offers")} size="lg" className="w-full">العودة</Button>
          </Card>
        </div>
      </Layout>
    );
  }

  const isPending = createOffer.isPending || updateOffer.isPending;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Button variant="ghost" className="mb-6 text-muted-foreground hover:text-foreground" onClick={() => setLocation("/admin")}>
          <ArrowRight className="h-4 w-4 ml-2" /> العودة للوحة التحكم
        </Button>

        <Card className="border-none shadow-xl overflow-hidden">
          <div className="h-3 w-full bg-gradient-to-r from-primary to-accent"></div>
          <CardHeader className="pb-6">
            <CardTitle className="text-2xl">{isEditing ? "تعديل العرض" : "إضافة عرض جديد"}</CardTitle>
            <CardDescription>
              {isEditing ? "قم بتعديل تفاصيل العرض الحالي وتحديث البيانات." : "أدخل تفاصيل العرض الترويجي الجديد ليتم نشره في النظام."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {(isLoadingBrands || (isEditing && isLoadingOffer)) ? (
              <div className="space-y-6">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-32 w-full" />
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="brandId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-bold">البراند</FormLabel>
                          <Select onValueChange={(v) => field.onChange(parseInt(v))} value={field.value ? field.value.toString() : undefined}>
                            <FormControl>
                              <SelectTrigger className="h-12 bg-muted/50 border-transparent focus:bg-background">
                                <SelectValue placeholder="اختر البراند" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {brands.map(brand => (
                                <SelectItem key={brand.id} value={brand.id.toString()}>{brand.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-bold">عنوان العرض</FormLabel>
                          <FormControl>
                            <Input placeholder="مثال: خصم 30% على جميع الوجبات" className="h-12 bg-muted/50 border-transparent focus:bg-background" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-bold">وصف العرض</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="اكتب تفاصيل وشروط العرض هنا..." 
                            className="resize-none h-32 bg-muted/50 border-transparent focus:bg-background" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-muted/30 rounded-xl border border-border/50">
                    <FormField
                      control={form.control}
                      name="discountType"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel className="text-base font-bold">نوع الخصم</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex gap-4"
                            >
                              <FormItem className="flex items-center space-x-2 space-x-reverse border rounded-lg p-3 w-full bg-background hover-elevate cursor-pointer">
                                <FormControl>
                                  <RadioGroupItem value="percentage" />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer text-sm m-0">نسبة مئوية (%)</FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-2 space-x-reverse border rounded-lg p-3 w-full bg-background hover-elevate cursor-pointer">
                                <FormControl>
                                  <RadioGroupItem value="amount" />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer text-sm m-0">قيمة ثابتة (ر.س)</FormLabel>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="discountValue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-bold">قيمة الخصم</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              className="h-12 text-lg font-bold bg-background ltr text-left" dir="ltr" 
                              {...field} 
                              value={field.value ?? ""} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="startDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel className="text-base font-bold mb-2">تاريخ البداية</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "h-12 w-full pl-3 text-right font-normal bg-muted/50 border-transparent focus:bg-background",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>اختر تاريخ</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) => isEditing ? false : date < new Date(new Date().setHours(0, 0, 0, 0))}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="endDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel className="text-base font-bold mb-2">تاريخ النهاية</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "h-12 w-full pl-3 text-right font-normal bg-muted/50 border-transparent focus:bg-background",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>اختر تاريخ</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) => date < form.getValues("startDate") || (!isEditing && date < new Date())}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-bold flex items-center gap-2">
                          <ImageIcon className="h-4 w-4" /> 
                          رابط الصورة <span className="text-muted-foreground font-normal text-sm">(اختياري)</span>
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com/image.jpg" className="h-12 bg-muted/50 border-transparent focus:bg-background ltr text-left" dir="ltr" {...field} />
                        </FormControl>
                        <FormDescription>رابط مباشر لصورة عالية الجودة لتمثيل العرض.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="pt-6 border-t flex justify-end gap-4">
                    <Button type="button" variant="outline" size="lg" className="px-8" onClick={() => setLocation("/admin")}>
                      إلغاء
                    </Button>
                    <Button type="submit" size="lg" className="px-10 font-bold" disabled={isPending}>
                      {isPending ? "جاري الحفظ..." : (
                        <>
                          <Save className="ml-2 h-5 w-5" /> حفظ العرض
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
