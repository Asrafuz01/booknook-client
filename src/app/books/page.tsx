"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Search, SlidersHorizontal } from "lucide-react";
import { API_URL } from "@/lib/api";
import { BOOK_CATEGORIES, type Book } from "@/types/book";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    const controller = new AbortController();
    async function loadBooks() {
      try {
        const response = await fetch(`${API_URL}/books`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load books.");
        const data = (await response.json()) as Book[];
        if (!controller.signal.aborted) setBooks(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!controller.signal.aborted) {
          toast.error(
            err instanceof Error ? err.message : "Could not load books. Please try again later."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadBooks();
    return () => controller.abort();
  }, []);

  const filteredBooks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return books.filter((book) => {
      const matchesCategory = category === "All" || book.category === category;
      const matchesSearch =
        !query ||
        [book.title, book.author, book.category].some((value) =>
          String(value ?? "").toLowerCase().includes(query)
        );
      return matchesCategory && matchesSearch;
    });
  }, [books, search, category]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">All Books</h1>
          <p className="mt-2 text-muted-foreground">
            Browse the shared shelf — {books.length} {books.length === 1 ? "title" : "titles"} and
            counting.
          </p>
        </div>
        <Link href="/add-book" className={buttonVariants()}>
          Add a Book
        </Link>
      </div>

      <div className="mb-8 flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title, author, or category..."
            className="pl-9"
            aria-label="Search books"
          />
        </div>
        <div className="relative sm:w-56">
          <SlidersHorizontal className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter by category"
            className="flex h-8 w-full rounded-lg border border-input bg-transparent pr-2 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="All">All categories</option>
            {BOOK_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted-foreground">
        Showing {filteredBooks.length} of {books.length} books
      </p>

      {filteredBooks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <p className="text-muted-foreground">
              {books.length === 0
                ? "No books have been added yet. Be the first to add one!"
                : "No books match your search. Try another title or category."}
            </p>
            {books.length > 0 ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
              >
                Clear filters
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
            <Card key={book._id} className="flex h-full flex-col overflow-hidden">
              <div className="aspect-[3/4] w-full overflow-hidden bg-muted">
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
              <CardHeader className="gap-2">
                <CardTitle className="line-clamp-2 text-lg">{book.title}</CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{book.category}</Badge>
                  <Badge variant={book.availableCopies > 0 ? "default" : "destructive"}>
                    {book.availableCopies > 0
                      ? `${book.availableCopies} available`
                      : "Not available"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-muted-foreground">by {book.author}</p>
              </CardContent>
              <CardFooter className="mt-auto">
                <Link
                  href={`/books/${book._id}`}
                  className={buttonVariants({ className: "w-full" })}
                >
                  View Details
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
