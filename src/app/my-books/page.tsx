"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import ProtectedRoute from "@/components/protected-route";
import { authClient } from "@/lib/auth-client";
import { fetchWithAuth } from "@/lib/api";
import { BOOK_CATEGORIES, type Book } from "@/types/book";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type EditForm = {
  title: string;
  author: string;
  category: string;
  image: string;
  description: string;
  totalCopies: string;
};

function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err) {
    const message = (err as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) return message;
  }
  return fallback;
}

function MyBooks() {
  const { data: session } = authClient.useSession();
  const email = session?.user.email;
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Book | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({
    title: "",
    author: "",
    category: "Fiction",
    image: "",
    description: "",
    totalCopies: "1",
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Book | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    if (!email) return;
    let active = true;
    async function loadBooks() {
      try {
        const response = await fetchWithAuth(
          `/books?email=${encodeURIComponent(email as string)}`
        );
        if (!response.ok) throw new Error("Could not load your books.");
        const data = (await response.json()) as Book[];
        if (active) setBooks(data);
      } catch (err) {
        toast.error(errorMessage(err, "Could not load your books."));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBooks();
    return () => {
      active = false;
    };
  }, [email]);

  function openEdit(book: Book) {
    setEditing(book);
    setEditForm({
      title: book.title,
      author: book.author,
      category: book.category || "Fiction",
      image: book.image,
      description: book.description,
      totalCopies: String(book.totalCopies),
    });
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const totalCopies = Number.parseInt(editForm.totalCopies, 10);
    if (!Number.isInteger(totalCopies) || totalCopies < 1) {
      toast.error("Total copies must be a whole number of at least 1.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetchWithAuth(
        `/books/${encodeURIComponent(editing._id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title: editForm.title.trim(),
            author: editForm.author.trim(),
            category: editForm.category,
            image: editForm.image.trim(),
            description: editForm.description.trim(),
            totalCopies,
          }),
        }
      );
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message || "Could not update this book.");
      }
      const updated = (await response.json()) as Book;
      setBooks((current) =>
        current.map((book) =>
          book._id === editing._id ? { ...book, ...updated } : book
        )
      );
      toast.success("Book updated.");
      setEditing(null);
    } catch (err) {
      toast.error(errorMessage(err, "Could not update this book."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      const response = await fetchWithAuth(
        `/books/${encodeURIComponent(deleting._id)}`,
        { method: "DELETE" }
      );
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message || "Could not delete this book.");
      }
      setBooks((current) => current.filter((book) => book._id !== deleting._id));
      toast.success("Book deleted.");
      setDeleting(null);
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete this book."));
    } finally {
      setDeletingBusy(false);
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">My Books</h1>
          <p className="mt-1 text-muted-foreground">
            Books you added to BookNook — {books.length} in total.
          </p>
        </div>
        <Link href="/add-book" className={buttonVariants()}>
          Add Book
        </Link>
      </div>

      {books.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            You have not added any books yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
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
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">{book.category}</Badge>
                  <Badge variant={book.availableCopies > 0 ? "default" : "destructive"}>
                    {book.availableCopies}/{book.totalCopies} available
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-muted-foreground">by {book.author}</p>
              </CardContent>
              <CardFooter className="mt-auto gap-2">
                <Button variant="outline" className="flex-1" onClick={() => openEdit(book)}>
                  <Pencil /> Edit
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => setDeleting(book)}
                >
                  <Trash2 /> Delete
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Edit dialog — pre-filled from the selected book */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Book</DialogTitle>
            <DialogDescription>Update the details of your book.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto">
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-title">Book Title</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-author">Author Name</Label>
              <Input
                id="edit-author"
                value={editForm.author}
                onChange={(e) => setEditForm({ ...editForm, author: e.target.value })}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Category</Label>
              <Select
                value={editForm.category}
                onValueChange={(value) => value && setEditForm({ ...editForm, category: value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {BOOK_CATEGORIES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-image">Book Image URL</Label>
              <Input
                id="edit-image"
                type="url"
                value={editForm.image}
                onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-copies">Total Copies</Label>
              <Input
                id="edit-copies"
                type="number"
                min={1}
                step={1}
                value={editForm.totalCopies}
                onChange={(e) => setEditForm({ ...editForm, totalCopies: e.target.value })}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-description">Short Description</Label>
              <Textarea
                id="edit-description"
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Custom delete confirmation — never window.confirm */}
      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this book?</DialogTitle>
            <DialogDescription>
              &quot;{deleting?.title}&quot; will be removed from the library. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={deletingBusy} onClick={handleDelete}>
              {deletingBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {deletingBusy ? "Deleting..." : "Yes, Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function MyBooksPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
      <ProtectedRoute>
        <MyBooks />
      </ProtectedRoute>
    </Suspense>
  );
}
