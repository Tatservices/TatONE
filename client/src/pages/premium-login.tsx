import { useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck, BarChart3, GaugeCircle, Workflow, Building2, Clock3,
  CheckCircle2, Eye, EyeOff, Mail, Lock, LogIn, ArrowRight, Sparkles, Globe,
  BadgeCheck, User, Smartphone, Sun, Moon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useSimpleAuth } from "@/components/auth/SimpleAuthProvider";
import logoImage from "@assets/jpg-01_1754366846628.jpg";

const brand = {
  primary: "from-[#0b4fcf] to-[#0a3aa2]",
  soft: "from-blue-50 to-indigo-50",
  ring: "focus-visible:ring-blue-600",
};

export default function PremiumLoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== "undefined" && document.documentElement.classList.contains("dark")
  );
  const [form, setForm] = useState({ username: "", password: "", remember: true });
  const [err, setErr] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useSimpleAuth();

  const toggleTheme = () => {
    setDark(d => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("tat_theme", next ? "dark" : "light");
      return next;
    });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setIsLoading(true);
    
    if (!form.username.trim()) {
      setErr("Please enter your username (email or ID).");
      setIsLoading(false);
      return;
    }
    if (!form.password || form.password.length < 6) {
      setErr("Password must be at least 6 characters.");
      setIsLoading(false);
      return;
    }

    try {
      await login(form.username, form.password);
      // Login successful - SimpleAuthProvider will handle redirect
    } catch (e: any) {
      setErr("Invalid credentials. Please try again or contact support.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-sky-50 dark:from-[#0b1730] dark:to-[#0c1530]">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <img src={logoImage} alt="TAT IFM" className="h-9 w-9 rounded-full ring-2 ring-white shadow object-contain" />
          <div className="leading-tight">
            <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-300">Welcome to</p>
            <h1 className="font-semibold text-slate-900 dark:text-white">
              TAT Integrated Facility Management
            </h1>
          </div>
        </div>
        <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={toggleTheme}>
          {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>
      </div>

      {/* Split layout */}
      <div className="mx-auto max-w-7xl px-4 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left value panel */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/70 to-white/40 dark:from-white/5 dark:to-white/10 backdrop-blur-xl border border-white/60 dark:border-white/10 p-8"
          >
            <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-gradient-to-br from-blue-200/40 to-indigo-200/40 blur-3xl dark:from-blue-600/20 dark:to-indigo-600/20" />
            <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-gradient-to-tl from-blue-100/50 to-indigo-100/50 blur-3xl dark:from-blue-700/10 dark:to-indigo-700/10" />

            <div className="flex items-center gap-2 mb-4">
              <Badge variant="secondary" className="bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200">
                <Sparkles className="h-4 w-4 mr-1" /> Enterprise Platform
              </Badge>
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200">
                <BadgeCheck className="h-4 w-4 mr-1" /> Production-Ready
              </Badge>
            </div>

            <h2 className="text-3xl lg:text-4xl font-semibold text-slate-900 dark:text-white">
              Operate faster with <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">TatGO</span>
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 max-w-xl">
              One workspace to manage enquiries, vendors, drivers, bookings, billing, SLAs and Six-Sigma analytics — built for
              <span className="font-medium"> B2B & B2C mobility</span> at scale.
            </p>

            {/* Feature grid */}
            <div className="mt-6 grid sm:grid-cols-2 gap-4">
              <Feature icon={Workflow} title="Smart Workflows" text="Enquiry → Assignment → Trip → Billing with SLAs." />
              <Feature icon={BarChart3} title="Analytics" text="Live KPIs, breach trend, revenue & conversion." />
              <Feature icon={GaugeCircle} title="Six Sigma" text="DMAIC dashboards & AI insights." />
              <Feature icon={ShieldCheck} title="Enterprise Security" text="RBAC, audit logs, and token auth." />
            </div>

            {/* Mini KPI strip */}
            <div className="mt-6 grid grid-cols-3 gap-3">
              <KPI label="System Allocation" value="61.6%" />
              <KPI label="SLA Compliance" value="97.9%" />
              <KPI label="Invoice Accuracy" value="99.2%" />
            </div>

            {/* Footer: trust bar */}
            <Separator className="my-6" />
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1"><Building2 className="h-4 w-4" /> CIN: U79110KA2025PTC201464</div>
              <div className="flex items-center gap-1"><Globe className="h-4 w-4" /> Bangalore, Karnataka</div>
              <div className="flex items-center gap-1"><Mail className="h-4 w-4" /> tatifmservices@gmail.com</div>
            </div>
          </motion.section>

          {/* Right login card */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.35 }}
            className="flex items-center"
          >
            <div className="w-full">
              <div className="rounded-3xl p-6 md:p-8 bg-white dark:bg-[#0b1220] border border-slate-200/70 dark:border-white/10 shadow-xl">
                <div className="flex items-center gap-3">
                  <img src={logoImage} alt="TAT IFM" className="h-10 w-10 rounded-full object-contain" />
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white">Secure Access Portal</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Sign in to continue to TatGO</p>
                  </div>
                </div>

                <form onSubmit={onSubmit} className="mt-6 space-y-4">
                  <div>
                    <Label htmlFor="username">Username</Label>
                    <div className="relative mt-1">
                      <Input
                        id="username"
                        className={`${brand.ring} pl-9`}
                        placeholder="name@company.com or employee ID"
                        value={form.username}
                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                        autoComplete="username"
                        aria-invalid={!!err && !form.username}
                        disabled={isLoading}
                      />
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button
                        type="button"
                        className="text-xs text-blue-700 hover:underline dark:text-blue-300"
                        onClick={() => (window.location.href = "/forgot-password")}
                      >
                        Forgot?
                      </button>
                    </div>
                    <div className="relative mt-1">
                      <Input
                        id="password"
                        type={showPass ? "text" : "password"}
                        className={`${brand.ring} pl-9 pr-9`}
                        placeholder="••••••••"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        autoComplete="current-password"
                        aria-invalid={!!err && (!form.password || form.password.length < 6)}
                        disabled={isLoading}
                      />
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                        aria-label={showPass ? "Hide password" : "Show password"}
                        onClick={() => setShowPass(s => !s)}
                        disabled={isLoading}
                      >
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Switch
                        id="remember"
                        checked={form.remember}
                        onCheckedChange={(v) => setForm({ ...form, remember: v })}
                        disabled={isLoading}
                      />
                      <Label htmlFor="remember" className="text-sm">Remember me</Label>
                    </div>
                    <a
                      href="/privacy"
                      className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      Privacy & security
                    </a>
                  </div>

                  {err && (
                    <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-md p-2">
                      {err}
                    </p>
                  )}

                  <Button 
                    type="submit" 
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        <LogIn className="h-4 w-4 mr-2" />
                        Login
                      </>
                    )}
                  </Button>

                  <div className="text-center text-xs text-slate-500 dark:text-slate-400">
                    Protected by enterprise security policies & audit logs
                  </div>

                  <Separator className="my-2" />
                  {/* SSO & OTP */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="w-full" 
                      disabled={isLoading}
                      onClick={() => {/* Future SSO implementation */}}
                    >
                      <img alt="G" src="https://www.gstatic.com/images/branding/product/1x/googleg_18dp.png" className="h-4 w-4 mr-2" />
                      Google
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="w-full" 
                      disabled={isLoading}
                      onClick={() => {/* Future SSO implementation */}}
                    >
                      <img alt="Ms" src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-4 w-4 mr-2" />
                      Microsoft
                    </Button>
                    <Button 
                      type="button" 
                      variant="secondary" 
                      className="w-full" 
                      disabled={isLoading}
                      onClick={() => (window.location.href = "/otp-login")}
                    >
                      <Smartphone className="h-4 w-4 mr-2" />
                      OTP Login
                    </Button>
                  </div>
                </form>

                {/* mini menu */}
                <div className="mt-6 grid grid-cols-2 gap-2 text-xs">
                  <QuickLink href="/features" label="Platform features" />
                  <QuickLink href="/help" label="Help center" />
                  <QuickLink href="/status" label="System status" />
                  <QuickLink href="/contact" label="Contact support" />
                </div>
              </div>

              {/* CTA strip */}
              <div className="mt-3 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ISO-ready processes • SLA controls • Audit logs
                </div>
                <a
                  href="/request-demo"
                  className="inline-flex items-center text-blue-700 hover:underline dark:text-blue-300"
                >
                  Request a demo <ArrowRight className="h-4 w-4 ml-1" />
                </a>
              </div>
            </div>
          </motion.section>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 pb-6 text-[11px] text-slate-500 dark:text-slate-400">
        © {new Date().getFullYear()} TAT Integrated Facility Management Services Pvt Ltd •
        #25, 1st Floor, 100ft Ring Road, Hoskerehalli, Banashankari 3rd Stage, Bangalore 560085 •
        GSTIN: 29AALCT8092M1ZB • PAN: AALCT8092M
      </div>
    </div>
  );
}

/** ————— helpers ————— */

function Feature({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 bg-white/60 dark:bg-white/5">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="font-medium text-slate-900 dark:text-white">{title}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">{text}</p>
        </div>
      </div>
    </div>
  );
}

function KPI({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 bg-white/70 dark:bg-white/5">
      <p className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-xl font-semibold text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} className="text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center">
      <ArrowRight className="h-3.5 w-3.5 mr-1" /> {label}
    </a>
  );
}