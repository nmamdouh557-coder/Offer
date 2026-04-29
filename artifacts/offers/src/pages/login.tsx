import { useState, useEffect, type FormEvent } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Tags, User, Lock, Eye, EyeOff, Loader2 } from "lucide-react";

const BRANDS = ["Shakir", "Yelo", "BBT", "Slice", "Pattie", "Chili", "Just C", "Mishmash", "Table"];

export default function Login() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error("الرجاء إدخال اسم المستخدم وكلمة المرور");
      return;
    }
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      toast.success("تم تسجيل الدخول بنجاح");
      setLocation("/offers");
    } catch (err) {
      const message = err instanceof Error ? err.message : "تعذر تسجيل الدخول";
      toast.error(message);
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex w-full bg-background" dir="rtl">
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-1 relative bg-primary text-primary-foreground overflow-hidden">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.4) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.3) 0%, transparent 50%)"
        }} />

        <div className="relative z-10 flex flex-col justify-center w-full max-w-2xl mx-auto px-16 py-20">
          <div className="inline-flex items-center justify-center w-44 h-44 rounded-3xl bg-primary-foreground/15 border border-primary-foreground/20 backdrop-blur-sm mb-12 shadow-xl">
            <span className="text-4xl font-black tracking-tight">العروض</span>
          </div>

          <h1 className="text-5xl font-bold leading-tight mb-3">
            نظام إدارة
          </h1>
          <h2 className="text-5xl font-bold leading-tight text-primary-foreground/90 mb-6">
            العروض الترويجية
          </h2>
          <p className="text-lg text-primary-foreground/80 leading-relaxed mb-12 max-w-lg">
            منصة احترافية مصممة لإدارة ومتابعة العروض الترويجية بفعالية عبر جميع علامات المجموعة التجارية.
          </p>

          <div className="flex items-center gap-4">
            <div className="flex -space-x-2 space-x-reverse">
              {BRANDS.slice(0, 5).map((b) => (
                <div
                  key={b}
                  className="w-10 h-10 rounded-full bg-primary-foreground/15 border-2 border-primary text-primary-foreground text-xs font-bold flex items-center justify-center backdrop-blur-sm"
                  title={b}
                >
                  {b[0]}
                </div>
              ))}
              <div className="w-10 h-10 rounded-full bg-primary-foreground text-primary text-xs font-bold flex items-center justify-center border-2 border-primary">
                +{BRANDS.length - 5}
              </div>
            </div>
            <span className="text-sm font-medium text-primary-foreground/80">
              تدير {BRANDS.length} علامات تجارية
            </span>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-center mb-8">
            <div className="h-14 w-14 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center shadow-md">
              <Tags className="h-7 w-7" />
            </div>
          </div>

          <div className="mb-10">
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-foreground">
              نظام إدارة العروض
            </h1>
            <p className="text-muted-foreground text-base">
              أدخل بياناتك للوصول إلى حسابك
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" data-testid="form-login">
            <div className="space-y-2">
              <Label
                htmlFor="username"
                className="text-xs font-bold tracking-wider uppercase text-muted-foreground"
              >
                اسم المستخدم
              </Label>
              <div className="relative">
                <User className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                <Input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="أدخل اسم المستخدم"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-12 pr-11 text-base bg-muted/40 border-transparent focus-visible:bg-card focus-visible:border-primary"
                  disabled={submitting}
                  data-testid="input-username"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="password"
                className="text-xs font-bold tracking-wider uppercase text-muted-foreground"
              >
                كلمة المرور
              </Label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="أدخل كلمة المرور"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pr-11 pl-11 text-base bg-muted/40 border-transparent focus-visible:bg-card focus-visible:border-primary"
                  disabled={submitting}
                  data-testid="input-password"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  data-testid="button-toggle-password"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full h-12 text-base font-bold shadow-md mt-2"
              disabled={submitting}
              data-testid="button-login"
            >
              {submitting ? (
                <>
                  <Loader2 className="ml-2 h-5 w-5 animate-spin" />
                  جاري تسجيل الدخول...
                </>
              ) : (
                "تسجيل الدخول"
              )}
            </Button>
          </form>

          <div className="mt-12 pt-8 border-t text-center space-y-1">
            <p className="text-xs text-muted-foreground tracking-wider">
              © {new Date().getFullYear()} نظام إدارة العروض الترويجية
            </p>
            <p className="text-xs text-muted-foreground/70">
              جميع الحقوق محفوظة
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
