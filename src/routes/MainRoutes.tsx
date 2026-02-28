import React, { lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

import Profile from "@/pages/Profile";
import AddProduct from "@/pages/AddProduct";
import Sales from "@/pages/Sales";
import Orders from "@/pages/Orders";
import Notifications from "@/pages/Notifications";
import KPI from "@/pages/KPI";
import Dashboard from "@/components/Dashboard";
import Ads from "@/pages/Ads";
import CreateAd from "@/pages/CreateAd";
import Users from "@/pages/Users";
import PaymentPortal from "@/pages/PaymentPortal";

import Index from "@/pages/Index";

import Login from "@/pages/Login";
import Apple from "@/pages/Apple";
import NotFound from "@/pages/NotFound";
import AuthRoute from "@/components/auth/AuthRoutes";
import ProtectedRoute from "@/components/auth/ProtectedRoutes";
import AppLayout from "@/components/layout/AppLayout";
import ImportProducts from "@/pages/ImportProducts";
import ProductSync from "@/pages/ProductSync";
import InventoryProducts from "@/pages/InventoryProducts";

import Integrations from "@/pages/Integrations";
import Documentation from "@/pages/Documentation";
import Notes from "@/pages/Notes";
import PredictiveAnalytics from "@/pages/PredictiveAnalytics";
import Wishlist from "@/pages/Wishlist";
import Autopilot from "@/pages/Autopilot";

import InventoryEnterprise from "@/pages/InventoryEnterprise";
import ForecastingEnterprise from "@/pages/ForecastingEnterprise";
import LegalCompliance from "@/pages/LegalCompliance";
import NegentropyAI from "@/pages/NegentropyAI";
import ComplianceHub from "@/pages/ComplianceHub";
import OnboardingWizard from "@/pages/OnboardingWizard";
import { Billing } from "@/pages/Billing";
import DeveloperSettings from "@/pages/DeveloperSettings";
import Support from "@/pages/Support";
import AdminSeedPage from "@/pages/AdminSeedPage";
import POSDataSimulator from "@/pages/POSDataSimulator";
import OperationalTasks from "@/pages/OperationalTasks";
import Sustainability from "@/pages/Sustainability";
import SupplyChain from "@/pages/SupplyChain";


const MainRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Auth routes - only accessible when not logged in */}
      <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
      <Route path="/apple" element={<AuthRoute><Apple /></AuthRoute>} />




      {/* Onboarding route - full screen without sidebar */}
      <Route path="/onboarding" element={<ProtectedRoute><OnboardingWizard /></ProtectedRoute>} />

      {/* Protected routes - only accessible when logged in */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Navigate to="/sustainability" replace />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/docs" element={<Documentation />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/kpi" element={<KPI />} />
        <Route path="/ads" element={<Ads />} />
        <Route path="/ads/create" element={<CreateAd />} />
        <Route path="/donate" element={<ComplianceHub />} />
        <Route path="/donations" element={<Navigate to="/donate?tab=donations" replace />} />
        <Route path="/users" element={<Users />} />
        <Route path="/payment" element={<PaymentPortal />} />

        <Route path="/import" element={<ImportProducts />} />
        <Route path="/sync" element={<ProductSync />} />
        <Route path="/inventory-products" element={<InventoryProducts />} />
        <Route path="/products" element={<Navigate to="/inventory-products" replace />} />
        <Route path="/products/add" element={<AddProduct />} />
        <Route path="/products/edit/:id" element={<AddProduct />} />

        <Route path="/integrations" element={<Integrations />} />
        <Route path="/developer" element={<DeveloperSettings />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/predictive-analytics" element={<PredictiveAnalytics />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/autopilot" element={<Autopilot />} />
        <Route path="/inventory-enterprise" element={<InventoryEnterprise />} />
        <Route path="/forecasting" element={<ForecastingEnterprise />} />
        <Route path="/legal" element={<ComplianceHub />} />
        <Route path="/sustainability" element={<Sustainability />} />
        <Route path="/supply-chain" element={<SupplyChain />} />
        <Route path="/support" element={<Support />} />
        {/* Redirect /negentropy to main dashboard - AI is now integrated there */}
        <Route path="/negentropy" element={<NegentropyAI />} />
        {/* Admin seed page for demo data */}
        <Route path="/admin/seed" element={<AdminSeedPage />} />
        <Route path="/data-simulator" element={<POSDataSimulator />} />
        <Route path="/operational-tasks" element={<OperationalTasks />} />


      </Route>

      {/* Default redirects */}
      <Route path="/" element={
        user ? <Navigate to="/sustainability" replace /> : <Navigate to="/login" replace />
      } />

      {/* 404 page */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default MainRoutes;
