"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import {
  BookOpen,
  BookMarked,
  Home,
  LogOut,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  User,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/books", label: "All Books" },
];

const privateLinks = [
  { href: "/add-book", label: "Add Book", icon: Plus },
  { href: "/my-books", label: "My Books", icon: BookMarked },
  { href: "/my-borrows", label: "My Borrows", icon: RotateCcw },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeMounted, setThemeMounted] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => setThemeMounted(true), []);

  const closeMobile = () => setMobileOpen(false);
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const links = session
    ? [...publicLinks, ...privateLinks.map(({ href, label }) => ({ href, label }))]
    : publicLinks;

  async function handleLogout() {
    closeMobile();
    const { error } = await authClient.signOut();
    if (error) {
      toast.error("Could not log out. Please try again.");
      return;
    }
    toast.success("Logged out successfully.");
    router.push("/");
    router.refresh();
  }

  const authActions: ReactNode = isPending ? (
    <span className="h-8 w-24 animate-pulse rounded-lg bg-muted" aria-hidden="true" />
  ) : session ? (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Open account menu"
      >
        <Avatar size="sm">
          <AvatarImage src={session.user.image ?? undefined} alt={session.user.name} />
          <AvatarFallback>{getInitials(session.user.name)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-medium text-foreground">
            {session.user.name}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <p className="truncate px-1.5 pb-1 text-xs text-muted-foreground">
          {session.user.email}
        </p>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            closeMobile();
            router.push("/profile");
          }}
        >
          <User />
          My Profile
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={handleLogout}>
          <LogOut />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          closeMobile();
          router.push("/login");
        }}
      >
        Login
      </Button>
      <Button
        size="sm"
        onClick={() => {
          closeMobile();
          router.push("/register");
        }}
      >
        Register
      </Button>
    </>
  );

  const desktopLinks = (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(link.href) ? "page" : undefined}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            isActive(link.href)
              ? "bg-muted font-semibold text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );

  const mobileLinks = (
    <nav className="flex flex-col gap-1" aria-label="Mobile">
      {publicLinks.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          onClick={closeMobile}
          aria-current={isActive(link.href) ? "page" : undefined}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            isActive(link.href)
              ? "bg-muted font-semibold text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <Home className="h-4 w-4" />
          {link.label}
        </Link>
      ))}
      {session
        ? privateLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={closeMobile}
              aria-current={isActive(link.href) ? "page" : undefined}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            isActive(link.href)
              ? "bg-muted font-semibold text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </Link>
          ))
        : null}
    </nav>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          onClick={closeMobile}
          className="flex items-center gap-2.5"
          aria-label="BookNook home"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="text-lg font-semibold tracking-tight">BookNook</span>
        </Link>

        {desktopLinks}

        <div className="hidden items-center gap-2 md:flex">{authActions}</div>

        <button
          type="button"
          disabled={!themeMounted}
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          aria-label={
            themeMounted && resolvedTheme === "dark"
              ? "Switch to light theme"
              : "Switch to dark theme"
          }
          className="flex size-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          {themeMounted && resolvedTheme === "dark" ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          className="flex size-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted md:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t bg-background px-4 py-3 md:hidden">
          {mobileLinks}
          <div className="mt-2 flex items-center gap-2 border-t pt-3">{authActions}</div>
        </div>
      ) : null}
    </header>
  );
}
