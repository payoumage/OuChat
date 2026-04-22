import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import ErrorBoundary from "@/components/ui/error-boundary";
import { BrowserRouter } from 'react-router-dom';
import Index from './pages/Index';
import { queryClient } from './lib/api';

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <TooltipProvider>
          <Index />
          <Toaster />
          <ReactQueryDevtools initialIsOpen={false} />
        </TooltipProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
