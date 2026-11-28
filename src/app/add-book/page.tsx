"use client";

import { Suspense, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, UploadCloud } from "lucide-react";
import ProtectedRoute from "@/components/protected-route";
import { authClient } from "@/lib/auth-client";
import { fetchWithAuth, uploadToImgbb } from "@/lib/api";
import { BOOK_CATEGORIES } from "@/types/book";
import { Button, buttonVariants } from "@/components/ui/button";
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
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err) {
    const message = (err as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) return message;
  }
  return fallback;
}

function AddBookForm() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState<string>("Fiction");
  const [description, setDescription] = useState("");
  const [totalCopies, setTotalCopies] = useState("1");
  const [imageUrl, setImageUrl] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setImageUrl("");
    setUploading(true);
    try {
      const url = await uploadToImgbb(file);
      setImageUrl(url);
      toast.success("Book image uploaded.");
    } catch (err) {
      setPreview(null);
      URL.revokeObjectURL(objectUrl);
      toast.error(errorMessage(err, "Could not upload the image."));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (uploading) {
      toast.error("Please wait for the image upload to finish.");
      return;
    }
    if (!imageUrl) {
      toast.error("Please upload a book image first.");
      return;
    }
    const copies = Number.parseInt(totalCopies, 10);
    if (!Number.isInteger(copies) || copies < 1) {
      toast.error("Total copies must be a whole number of at least 1.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetchWithAuth("/books", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          author: author.trim(),
          category,
          image: imageUrl,
          description: description.trim(),
          totalCopies: copies,
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message || "Could not add the book.");
      }
      toast.success("Book added to the library!");
      router.push("/my-books");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "Could not add the book."));
    } finally {
      setSubmitting(false);
    }
  }

  const busy = submitting || uploading;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Add a Book</CardTitle>
          <CardDescription>
            Share a book with the BookNook community. Fill in the details below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="title">Book Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Pragmatic Programmer"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="author">Author Name</Label>
              <Input
                id="author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Andrew Hunt"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(value) => value && setCategory(value)}>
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
              <Label htmlFor="totalCopies">Total Copies</Label>
              <Input
                id="totalCopies"
                type="number"
                min={1}
                step={1}
                value={totalCopies}
                onChange={(e) => setTotalCopies(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="image">Book Image</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="image"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="max-w-xs"
                />
                {uploading ? (
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                  </span>
                ) : null}
              </div>
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt="Selected book cover preview"
                  className="mt-2 aspect-[3/4] w-24 rounded-md border object-cover"
                />
              ) : (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <UploadCloud className="h-4 w-4" />
                  Uploading to ImgBB — a preview appears here once selected.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="description">Short Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this book about?"
                rows={4}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="addedByName">User Name</Label>
                <Input id="addedByName" value={session?.user.name ?? ""} readOnly />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="addedByEmail">User Email</Label>
                <Input id="addedByEmail" value={session?.user.email ?? ""} readOnly />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <Link href="/books" className={buttonVariants({ variant: "outline" })}>
                Cancel
              </Link>
              <Button type="submit" disabled={busy}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submitting ? "Adding..." : "Add Book"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AddBookPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
      <ProtectedRoute>
        <AddBookForm />
      </ProtectedRoute>
    </Suspense>
  );
}
