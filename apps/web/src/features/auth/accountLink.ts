// Where the header's account icon goes for the person signed in.
import { useAuth } from "@ishavya/shared-auth";
import { isAstrologerApproved } from "./astrologerSession";

export type AccountLink =
  | { kind: "signIn"; label: string }
  | { kind: "link"; to: string; label: string };

export function accountLinkFor(user: { id?: string; role?: string; user_metadata?: { role?: string } } | null | undefined, approved: (id: string) => boolean): AccountLink {
  if (!user) return { kind: "signIn", label: "Sign in" };
  const astrologer = user.role === "astrologer" || user.user_metadata?.role === "astrologer";
  if (astrologer) {
    // Approved astrologers work from their dashboard; the rest finish onboarding there too.
    return { kind: "link", to: "/astrologer", label: user.id && approved(user.id) ? "Astrologer dashboard" : "Finish astrologer onboarding" };
  }
  return { kind: "link", to: "/profile", label: "My account" };
}

export function useAccountLink(): AccountLink & { signIn: () => void } {
  const { isLoggedIn, user, openAuth } = useAuth();
  return { ...accountLinkFor(isLoggedIn ? (user as any) : null, isAstrologerApproved), signIn: openAuth };
}
