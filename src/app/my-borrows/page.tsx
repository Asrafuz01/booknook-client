"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, LibraryBig } from "lucide-react";
import ProtectedRoute from "@/components/protected-route";
import { fetchWithAuth } from "@/lib/api";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Borrow = {
  _id: string;
  bookId: string;
  bookTitle: string;
  bookImage: string;
  userEmail: string;
  userName: string;
  borrowDate: string;
  returnDate: string | null;
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err) {
    const message = (err as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) return message;
  }
  return fallback;
}

function MyBorrows() {
  const [borrows, setBorrows] = useState<Borrow[]>([]);
  const [loading, setLoading] = useState(true);
  const [returningId, setReturningId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadBorrows() {
      try {
        const response = await fetchWithAuth("/borrows", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load your borrows.");
        const data = (await response.json()) as Borrow[];
        if (!controller.signal.aborted) setBorrows(data);
      } catch (err) {
        if (!controller.signal.aborted) {
          toast.error(errorMessage(err, "Could not load your borrows."));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadBorrows();
    return () => controller.abort();
  }, []);

  async function handleReturn(borrow: Borrow) {
    setReturningId(borrow._id);
    try {
      const response = await fetchWithAuth(
        `/borrows/${encodeURIComponent(borrow._id)}`,
        { method: "DELETE" }
      );
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message || "Could not return this book.");
      }
      setBorrows((current) => current.filter((item) => item._id !== borrow._id));
      toast.success(`"${borrow.bookTitle}" returned successfully.`);
    } catch (err) {
      toast.error(errorMessage(err, "Could not return this book."));
    } finally {
      setReturningId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">My Borrows</h1>
          <p className="mt-1 text-muted-foreground">
            Books you have borrowed — {borrows.length} active{" "}
            {borrows.length === 1 ? "borrow" : "borrows"}.
          </p>
        </div>
        <Link href="/books" className={buttonVariants({ variant: "outline" })}>
          Browse Books
        </Link>
      </div>

      {borrows.length === 0 ? (
        <Card>
          <CardHeader className="items-center text-center">
            <LibraryBig className="h-10 w-10 text-muted-foreground" />
            <CardTitle>No active borrows</CardTitle>
            <CardDescription>
              You have not borrowed any books yet. Find something good to read!
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-8">
            <Link href="/books" className={buttonVariants()}>
              Browse All Books
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Image</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Borrow Date</TableHead>
                  <TableHead>Return Date</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {borrows.map((borrow) => (
                  <TableRow key={borrow._id}>
                    <TableCell>
                      <div className="h-14 w-10 overflow-hidden rounded bg-muted">
                        {borrow.bookImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={borrow.bookImage}
                            alt={`Cover of ${borrow.bookTitle}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            —
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{borrow.bookTitle}</TableCell>
                    <TableCell>{formatDate(borrow.borrowDate)}</TableCell>
                    <TableCell>{formatDate(borrow.returnDate)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={returningId === borrow._id}
                        onClick={() => handleReturn(borrow)}
                      >
                        {returningId === borrow._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : null}
                        {returningId === borrow._id ? "Returning..." : "Return Book"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function MyBorrowsPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
      <ProtectedRoute>
        <MyBorrows />
      </ProtectedRoute>
    </Suspense>
  );
}
