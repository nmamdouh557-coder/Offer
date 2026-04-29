import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { Tags } from "lucide-react";
import loginHero from "../assets/login-hero.png";

export default function Login() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated) {
      setLocation("/offers");
    }
  }, [isAuthenticated, setLocation]);

  if (isLoading || isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center" dir="rtl">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <Tags className="h-12 w-12 text-primary opacity-50" />
          <div className="h-4 w-32 bg-muted rounded-full"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex w-full bg-background" dir="rtl">
      <div className="flex-1 hidden lg:flex relative bg-muted">
        <div className="absolute inset-0 bg-primary/10 mix-blend-multiply z-10" />
        <img 
          src={loginHero} 
          alt="Hospitality Hero" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent z-20 flex items-end p-12">
          <div className="max-w-xl text-foreground">
            <h2 className="text-4xl font-bold mb-4">نظام إدارة العروض</h2>
            <p className="text-lg opacity-90 font-medium">بوابة مركزية لإدارة ومتابعة العروض الترويجية عبر جميع العلامات التجارية للمجموعة.</p>
          </div>
        </div>
      </div>
      
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-8">
          <div className="flex flex-col items-center text-center space-y-2 mb-8">
            <div className="h-16 w-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-4">
              <Tags className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">مرحباً بك</h1>
            <p className="text-muted-foreground">سجل دخولك للوصول إلى مدير العروض</p>
          </div>

          <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-xl">تسجيل الدخول للموظفين</CardTitle>
              <CardDescription>
                استخدم حسابك المؤسسي للمتابعة
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <Button 
                size="lg" 
                className="w-full font-bold text-lg h-14" 
                onClick={() => login()}
              >
                تسجيل الدخول
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
