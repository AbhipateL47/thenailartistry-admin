import { useState, useRef, useEffect } from "react";
import { Menu, Search, MoreVertical, Bell, Package, ShoppingCart, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import apiClient from "@/api/client";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/shared/hooks/useDebounce";

interface HeaderProps {
  onMenuClick: () => void;
  isSidebarOpen?: boolean;
  isCollapsed?: boolean;
}

interface SearchResult {
  id: string;
  label: string;
  sublabel?: string;
  category: "product" | "order" | "customer";
  href: string;
  image?: string;
}

const fetchGlobalSearch = async (query: string): Promise<SearchResult[]> => {
  const q = encodeURIComponent(query);
  const [productsRes, ordersRes, customersRes] = await Promise.allSettled([
    apiClient.get(`/api/v1/admin/products?search=${q}&limit=4`),
    apiClient.get(`/api/v1/admin/orders?search=${q}&limit=4`),
    apiClient.get(`/api/v1/admin/customers?search=${q}&limit=4`),
  ]);

  const results: SearchResult[] = [];

  if (productsRes.status === "fulfilled") {
    const products = productsRes.value.data?.data ?? [];
    products.forEach((p: any) => {
      results.push({
        id: p._id,
        label: p.title || p.name || "Unnamed Product",
        sublabel: p.productCode || p.status,
        category: "product",
        href: `/products/view/${p.productCode || p._id}`,
        image: p.primaryImage,
      });
    });
  }

  if (ordersRes.status === "fulfilled") {
    const orders = ordersRes.value.data?.data ?? [];
    orders.forEach((o: any) => {
      results.push({
        id: o._id,
        label: o.orderNumber || `Order #${o._id.slice(-8)}`,
        sublabel: o.status,
        category: "order",
        href: `/orders/${o._id}`,
      });
    });
  }

  if (customersRes.status === "fulfilled") {
    const customers = customersRes.value.data?.data ?? [];
    customers.forEach((c: any) => {
      results.push({
        id: c._id,
        label: c.name || c.email || "Unknown",
        sublabel: c.email || c.phone,
        category: "customer",
        href: `/customers`,
      });
    });
  }

  return results;
};

const CATEGORY_META = {
  product: { label: "Products", icon: Package },
  order: { label: "Orders", icon: ShoppingCart },
  customer: { label: "Customers", icon: Users },
};

export function Header({ onMenuClick, isSidebarOpen = true, isCollapsed = false }: HeaderProps) {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeResultIdx, setActiveResultIdx] = useState(-1);

  const menuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const notificationsButtonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });
  const [notificationsPosition, setNotificationsPosition] = useState({ top: 0, right: 0 });

  const debouncedQuery = useDebounce(searchQuery, 300);
  const showDropdown = isSearchFocused && debouncedQuery.length >= 2;

  const { data: searchResults = [], isLoading: isSearching } = useQuery({
    queryKey: ["globalSearch", debouncedQuery],
    queryFn: () => fetchGlobalSearch(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
    staleTime: 30 * 1000,
  });

  const groupedResults = (["product", "order", "customer"] as const).reduce((acc, cat) => {
    const items = searchResults.filter((r) => r.category === cat);
    if (items.length > 0) acc[cat] = items;
    return acc;
  }, {} as Record<string, SearchResult[]>);

  const flatResults = Object.values(groupedResults).flat();

  const notifications = [
    { id: 1, message: "New order received", time: "2 minutes ago", type: "order" },
    { id: 2, message: "Product stock low", time: "3 hours ago", type: "stock" },
  ];

  useEffect(() => {
    if (isMenuOpen && menuButtonRef.current) {
      const rect = menuButtonRef.current.getBoundingClientRect();
      setMenuPosition({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
    }
    if (isNotificationsOpen && notificationsButtonRef.current) {
      const rect = notificationsButtonRef.current.getBoundingClientRect();
      setNotificationsPosition({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
    }
  }, [isMenuOpen, isNotificationsOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node) &&
          menuButtonRef.current && !menuButtonRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node) &&
          notificationsButtonRef.current && !notificationsButtonRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMenuOpen(false);
        setIsNotificationsOpen(false);
        setIsSearchFocused(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, []);

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveResultIdx((i) => Math.min(i + 1, flatResults.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveResultIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      if (activeResultIdx >= 0 && flatResults[activeResultIdx]) {
        navigate(flatResults[activeResultIdx].href);
        setSearchQuery("");
        setIsSearchFocused(false);
      } else if (debouncedQuery) {
        navigate(`/products?search=${encodeURIComponent(debouncedQuery)}`);
        setSearchQuery("");
        setIsSearchFocused(false);
      }
    }
  };

  const handleResultClick = (result: SearchResult) => {
    navigate(result.href);
    setSearchQuery("");
    setIsSearchFocused(false);
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    try {
      await apiClient.post("/api/v1/admin/auth/logout");
    } catch {}
    window.location.href = "/login";
  };

  const handleSettings = () => {
    setIsMenuOpen(false);
    navigate("/settings");
  };

  return (
    <>
      <header className={`fixed top-0 right-0 left-0 h-[65px] z-40 bg-white border-b border-border transition-all duration-300 ${isSidebarOpen ? (isCollapsed ? "lg:left-16" : "lg:left-64") : "lg:left-0"}`}>
        <div className="flex items-center justify-between h-full px-3 md:px-4 lg:px-6 max-w-full">
          <div className="flex items-center gap-2 md:gap-4 flex-1 min-w-0">
            <Button variant="ghost" size="icon" onClick={onMenuClick} className="flex-shrink-0">
              <Menu className="h-5 w-5" />
            </Button>

            {/* Global Search */}
            <div className="hidden md:flex flex-1 max-w-md min-w-0 relative" ref={searchRef}>
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setActiveResultIdx(-1); }}
                  onFocus={() => setIsSearchFocused(true)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search products, orders, customers…"
                  className="w-full h-10 pl-9 pr-8 text-sm border border-input rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => { setSearchQuery(""); searchInputRef.current?.focus(); }} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Search Dropdown */}
              {showDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-border rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto">
                  {isSearching ? (
                    <div className="px-4 py-3 text-sm text-muted-foreground">Searching…</div>
                  ) : flatResults.length === 0 ? (
                    <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                      No results for &ldquo;{debouncedQuery}&rdquo;
                    </div>
                  ) : (
                    Object.entries(groupedResults).map(([cat, items]) => {
                      const meta = CATEGORY_META[cat as keyof typeof CATEGORY_META];
                      const Icon = meta.icon;
                      return (
                        <div key={cat}>
                          <div className="px-3 py-1.5 flex items-center gap-2 bg-muted/50 border-b border-border">
                            <Icon className="h-3 w-3 text-muted-foreground" />
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{meta.label}</span>
                          </div>
                          {items.map((result) => {
                            const globalIdx = flatResults.indexOf(result);
                            return (
                              <button
                                key={result.id}
                                onClick={() => handleResultClick(result)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/70 text-left transition-colors ${globalIdx === activeResultIdx ? "bg-muted/70" : ""}`}
                              >
                                {result.image ? (
                                  <img src={result.image} alt={result.label} className="w-7 h-7 rounded object-cover flex-shrink-0" />
                                ) : (
                                  <div className="w-7 h-7 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                                    <Icon className="h-3.5 w-3.5 text-primary" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate">{result.label}</p>
                                  {result.sublabel && <p className="text-xs text-muted-foreground truncate">{result.sublabel}</p>}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })
                  )}
                  {flatResults.length > 0 && (
                    <div className="px-3 py-2 border-t border-border">
                      <button onClick={() => { navigate(`/products?search=${encodeURIComponent(debouncedQuery)}`); setSearchQuery(""); setIsSearchFocused(false); }} className="text-xs text-primary hover:underline">
                        Press Enter to search all products for &ldquo;{debouncedQuery}&rdquo;
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 md:gap-2 flex-shrink-0">
            <div className="relative">
              <Button ref={notificationsButtonRef} variant="ghost" size="icon" className="h-9 w-9 relative" onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}>
                <Bell className="h-5 w-5" />
                {notifications.length > 0 && <span className="absolute top-1 right-1 h-2 w-2 bg-primary rounded-full" />}
              </Button>
            </div>
            <div className="relative">
              <Button ref={menuButtonRef} variant="ghost" size="icon" className="h-9 w-9" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                <MoreVertical className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Notifications Popup */}
      {isNotificationsOpen && createPortal(
        <div ref={notificationsRef} className="fixed bg-white border border-border rounded-md shadow-lg z-[100] flex flex-col max-h-[280px]"
          style={{ top: `${notificationsPosition.top}px`, right: `${notificationsPosition.right}px`, width: "calc(100vw - 2rem)", maxWidth: "20rem" }}>
          <div className="p-4 border-b border-border flex-shrink-0">
            <h3 className="font-semibold text-sm">Notifications</h3>
          </div>
          <div className="overflow-y-auto flex-1 min-h-0">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">No notifications</div>
            ) : (
              <div className="py-2">
                {notifications.map((n) => (
                  <div key={n.id} className="px-4 py-3 hover:bg-muted cursor-pointer transition-colors border-b border-border last:border-b-0">
                    <p className="text-sm font-medium text-foreground">{n.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{n.time}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Menu Dropdown */}
      {isMenuOpen && createPortal(
        <div ref={menuRef} className="fixed bg-white border border-border rounded-md shadow-lg z-[100]"
          style={{ top: `${menuPosition.top}px`, right: `${menuPosition.right}px`, width: "12rem" }}>
          <div className="py-1">
            <button onClick={handleSettings} className="w-full text-left px-4 py-2 text-sm hover:bg-muted transition-colors">Settings</button>
            <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm hover:bg-muted text-destructive transition-colors">Logout</button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
