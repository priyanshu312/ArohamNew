import { QueryClientProvider } from "@tanstack/react-query";
import { CartProvider, WishlistProvider } from "@ishavya/shared-state";
import { AuthProvider } from "@ishavya/shared-auth";
import { queryClient } from "@/lib/queryClient";
import { AppRouter } from "@/router/AppRouter";
import { CartToast } from "@/components/feedback/CartToast";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <AppRouter />
          </WishlistProvider>
          <CartToast />
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
