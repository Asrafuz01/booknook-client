"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, LibraryBig } from "lucide-react";
import ProtectedRoute from "@/components/protected-route";
import { authClient } from "@/lib/auth-client";
import { fetchWithAuth } from "@/lib/api";
import type { Book } from "@/types/book";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function defaultReturnDate() {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date.toISOString().slice(0, 10);
}

function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err) {
    const message = (err as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) return message;
  }
  return fallback;
}

function BookDetails() {
  const params = useParams();
  const router = useRouter();
  const rawId = params?.id;
  const id = String(Array.isArray(rawId) ? (rawId[0] ?? "") : (rawId ?? ""));
  const { data: session } = authClient.useSession();
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [borrowOpen, setBorrowOpen] = useState(false);
  const [returnDate, setReturnDate] = useState(defaultReturnDate);
  const [borrowing, setBorrowing] = useState(false);

  // Client page metadata cannot be dynamic; reflect the loaded book in the tab title.
  useEffect(() => {
    document.title = book ? `BookNook | ${book.title}` : "BookNook | Book Details";
    return () => {
      document.title = "BookNook | Book Details";
    };
  }, [book]);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setNotFound(true);
      return;
    }
    let active = true;
    async function loadBook() {
      try {
        setError(null);
        const response = await fetchWithAuth(`/books/${encodeURIComponent(id)}`);
        if (response.status === 404) {
          if (active) setNotFound(true);
          return;
        }
        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Please log in to view this book."
              : "Could not load this book."
          );
        }
        const data = (await response.json()) as Book;
        if (active) setBook(data);
      } catch (err) {
        const message = errorMessage(err, "Could not load this book.");
        if (active) setError(message);
        toast.error(message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBook();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleBorrow(event: FormEvent) {
    event.preventDefault();
    if (!session?.user) {
      toast.error("Please log in to borrow this book.");
      router.push(`/login?callbackUrl=${encodeURIComponent(`/books/${book?._id ?? id}`)}`);
      return;
    }
    if (!book || !returnDate) {
      toast.error("Please choose a return date.");
      return;
    }
    setBorrowing(true);
    try {
      const response = await fetchWithAuth("/borrows", {
        method: "POST",
        body: JSON.stringify({
          bookId: book._id,
          bookTitle: book.title,
          bookImage: book.image,
          userName: session?.user.name || "",
          returnDate,
        }),
      });
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      if (!response.ok) {
        throw new Error(body?.message || "Could not borrow this book.");
      }
      toast.success("Book borrowed! Return it by the date you selected.");
      setBook((current) =>
        current ? { ...current, availableCopies: Math.max(0, current.availableCopies - 1) } : current
      );
      setBorrowOpen(false);
    } catch (err) {
      toast.error(errorMessage(err, "Could not borrow this book."));
    } finally {
      setBorrowing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-20 text-center">
        <LibraryBig className="h-12 w-12 text-muted-foreground" />
        <h1 className="text-2xl font-semibold">Book not found</h1>
        <p className="text-muted-foreground">
          This book may have been removed from the library.
        </p>
        <Link href="/books" className={buttonVariants()}>
          Back to All Books
        </Link>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-20 text-center">
        <LibraryBig className="h-12 w-12 text-muted-foreground" />
        <h1 className="text-2xl font-semibold">Could not load this book</h1>
        <p className="text-muted-foreground">{error ?? "Something went wrong. Please try again."}</p>
        <div className="flex gap-2">
          <Button type="button" onClick={() => window.location.reload()}>
            Try Again
          </Button>
          <Link href="/books" className={buttonVariants({ variant: "outline" })}>
            Back to All Books
          </Link>
        </div>
      </div>
    );
  }

  const unavailable = book.availableCopies <= 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <Link href="/books" className={buttonVariants({ variant: "ghost" })}>
          ← All Books
        </Link>
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-6 md:grid-cols-[minmax(0,16rem)_1fr] md:p-6">
          <div className="aspect-[2/3] w-full overflow-hidden rounded-lg bg-muted md:aspect-auto md:h-full md:min-h-80">
            {book.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={book.image}
                alt={`Cover of ${book.title}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No cover image
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">{book.title}</h1>
              <p className="mt-1 text-muted-foreground">by {book.author}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{book.category}</Badge>
              <Badge variant={unavailable ? "destructive" : "default"}>
                {unavailable ? "Not Available" : `${book.availableCopies} of ${book.totalCopies} available`}
              </Badge>
            </div>
            <div>
              <h2 className="mb-1 text-sm font-semibold">Description</h2>
              <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                {book.description || "No description provided."}
              </p>
            </div>
            <div className="rounded-lg border bg-muted/40 p-4 text-sm">
              <p>
                <span className="text-muted-foreground">Added by: </span>
                {book.addedByName || "Unknown"}
              </p>
              <p className="mt-1 break-all">
                <span className="text-muted-foreground">Email: </span>
                {book.addedByEmail}
              </p>
            </div>
            <div className="mt-auto">
              <Button
                size="lg"
                disabled={unavailable}
                onClick={() => {
                  setReturnDate(defaultReturnDate());
                  setBorrowOpen(true);
                }}
              >
                {unavailable ? "Not Available" : "Borrow This Book"}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Dialog open={borrowOpen} onOpenChange={setBorrowOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Borrow this book</DialogTitle>
            <DialogDescription>
              Confirm your details and choose when you will return it.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBorrow} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="borrowerName">User Name</Label>
              <Input id="borrowerName" value={session?.user.name ?? ""} readOnly />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="borrowerEmail">User Email</Label>
              <Input id="borrowerEmail" value={session?.user.email ?? ""} readOnly />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="returnDate">Return Date</Label>
              <Input
                id="returnDate"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBorrowOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={borrowing}>
                {borrowing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {borrowing ? "Confirming..." : "Confirm Borrow"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function BookDetailsPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
      <ProtectedRoute>
        <BookDetails />
      </ProtectedRoute>
    </Suspense>
  );
}
