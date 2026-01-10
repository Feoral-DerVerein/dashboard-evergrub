import React from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import AppProviders from "@/components/AppProviders";
import MainRoutes from "@/routes/MainRoutes";

const App = () => (
  <ErrorBoundary>
    <AppProviders>
      <MainRoutes />
    </AppProviders>
  </ErrorBoundary>
);

export default App;
