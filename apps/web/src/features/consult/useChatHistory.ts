// "My past consultations": the customer's chats and the messages of the one
// being read.
import { useEffect, useState } from "react";
import { useAuth } from "@ishavya/shared-auth";
import { useProducts } from "@ishavya/shared-hooks/useProducts";
import { listChatMessages, listChatSessions } from "./api";
import { WELCOME_TEXT, toChatMessage } from "./chatMessages";
import type { ChatMessage } from "./types";

export function useChatHistory() {
  const { isLoggedIn, user, openAuth } = useAuth();
  const { products } = useProducts();
  const [isOpen, setIsOpen] = useState(false);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Signing out hides the previous customer's chats.
  useEffect(() => {
    if (!isLoggedIn || !user) {
      setSessions([]);
      setSelected(null);
      setMessages([]);
    }
  }, [isLoggedIn, user]);

  const select = async (sess: any) => {
    setSelected(sess);
    setMessages([]);
    try {
      const rows = await listChatMessages(sess.id);
      setMessages(
        rows
          .filter(m => (m.text || m.message_text) !== WELCOME_TEXT)
          .map(m => toChatMessage(m, slug => products.find(p => p.slug === slug))),
      );
    } catch (e) {
      console.error("Could not load past chat", e);
    }
  };

  const open = async () => {
    if (!isLoggedIn || !user?.id) { openAuth(); return; }
    setIsOpen(true);
    setMessages([]);
    try {
      const list = await listChatSessions();
      setSessions(list);
      if (list.length > 0) void select(list[0]);
      else setSelected(null);
    } catch (e) {
      console.error("Could not load past chats", e);
    }
  };

  return { isOpen, open, close: () => setIsOpen(false), sessions, selected, messages, select };
}
