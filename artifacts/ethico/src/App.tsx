import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth";
import { AppLayout } from "@/components/layout/app-layout";
import NotFound from "@/pages/not-found";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Policies from "@/pages/policies/index";
import CreatePolicy from "@/pages/policies/new";
import PolicyDetail from "@/pages/policies/detail";

const queryClient = new QueryClient();

import Workflows from "@/pages/workflows/index";
import Campaigns from "@/pages/campaigns/index";
import CreateCampaign from "@/pages/campaigns/new";
import CampaignDetail from "@/pages/campaigns/detail";
import Users from "@/pages/users";
import Notifications from "@/pages/notifications";
import Settings from "@/pages/settings";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      {/* Protected Routes */}
      <Route>
        <AppLayout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/policies/new" component={CreatePolicy} />
            <Route path="/policies/:id" component={PolicyDetail} />
            <Route path="/policies" component={Policies} />
            
            <Route path="/workflows" component={Workflows} />
            <Route path="/campaigns/new" component={CreateCampaign} />
            <Route path="/campaigns/:id" component={CampaignDetail} />
            <Route path="/campaigns" component={Campaigns} />
            
            <Route path="/users" component={Users} />
            <Route path="/notifications" component={Notifications} />
            <Route path="/settings" component={Settings} />
            <Route component={NotFound} />
          </Switch>
        </AppLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
