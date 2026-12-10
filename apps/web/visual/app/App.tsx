import { CartProvider } from "@ishavya/shared-state";
import { AuthProvider } from "@ishavya/shared-auth";
import { WishlistProvider } from "@ishavya/shared-state";
import { AppRouter } from "@visual/router/AppRouter";

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <AppRouter />
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}

