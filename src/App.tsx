import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { LanguageProvider } from "./contexts/LanguageContext";
import { CurrencyProvider } from "./contexts/CurrencyContext";
import CookieConsent from "./components/shared/CookieConsent";
import FeedbackButton from "./components/shared/FeedbackButton";
import ErrorBoundary from "./components/ErrorBoundary";
import { usePageTracking } from "./hooks/useAnalytics";
import Index from "./pages/Index";
import Features from "./pages/Features";
import HowItWorks from "./pages/HowItWorks";
import Pricing from "./pages/Pricing";
import FAQ from "./pages/FAQ";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Demo from "./pages/Demo";
import About from "./pages/About";
import Blog from "./pages/Blog";
import Contact from "./pages/Contact";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import NotFound from "./pages/NotFound";
import BecomeExpert from "./pages/BecomeExpert";
import EduCoins from "./pages/EduCoins";
import Pratibimb from "./pages/Pratibimb";
import ForStudents from "./pages/ForStudents";
import ForParents from "./pages/ForParents";
import ApiDocs from "./pages/ApiDocs";
import IPPortfolio from "./pages/IPPortfolio";
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
    mutations: {
      retry: 1,
    },
  },
});

const AppContent = () => {
  usePageTracking();
  return (
    <>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/features" element={<Features />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/dashboard" element={
          <ErrorBoundary componentName="Dashboard">
            <Dashboard />
          </ErrorBoundary>
        } />
        <Route path="/demo" element={
          <ErrorBoundary componentName="Demo">
            <Demo />
          </ErrorBoundary>
        } />
        <Route path="/about" element={<About />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/become-expert" element={<BecomeExpert />} />
        <Route path="/educoins" element={<EduCoins />} />
        <Route path="/pratibimb" element={<Pratibimb />} />
        <Route path="/for-students" element={<ForStudents />} />
        <Route path="/for-parents" element={<ForParents />} />
        <Route path="/docs/api" element={<ApiDocs />} />
        <Route path="/ip-portfolio" element={<IPPortfolio />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <CookieConsent />
      <FeedbackButton />
    </>
  );
};

const App = () => (
  <ErrorBoundary componentName="App">
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <LanguageProvider>
        <CurrencyProvider>
          <QueryClientProvider client={queryClient}>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <AppContent />
              </BrowserRouter>
            </TooltipProvider>
          </QueryClientProvider>
        </CurrencyProvider>
      </LanguageProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
