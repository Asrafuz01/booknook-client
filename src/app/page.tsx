"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Search, CalendarCheck, RotateCcw, Heart, Users, BookOpen, Clock3 } from "lucide-react";
import HomeSlider from "@/components/home-slider";
import MotionReveal from "@/components/motion-reveal";
import { API_URL } from "@/lib/api";
import type { Book } from "@/types/book";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const borrowSteps = [
  {
    icon: Search,
    title: "Browse & Pick",
    text: "Search the shelf, compare copies, and open any book for the full description.",
  },
  {
    icon: CalendarCheck,
    title: "Borrow for a Few Days",
    text: "Choose a return date when you borrow — the available count drops immediately.",
  },
  {
    icon: RotateCcw,
    title: "Return & Share",
    text: "Return it from My Borrows so the copy goes back on the shelf for someone else.",
  },
];

const readerHighlights = [
  {
    icon: BookOpen,
    title: "A shelf built by readers",
    text: "Every title is added by someone in the community, not a faceless catalog.",
  },
  {
    icon: Clock3,
    title: "Clear availability",
    text: "See exactly how many copies are free before you decide to borrow.",
  },
  {
    icon: Users,
    title: "Made for sharing",
    text: "One simple return flow keeps books circulating instead of gathering dust.",
  },
  {
    icon: Heart,
    title: "Free to explore",
    text: "Anyone can browse All Books — an account is only needed to add or borrow.",
  },
];

export default function Home() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadNewArrivals() {
      try {
        const response = await fetch(`${API_URL}/books?limit=6`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load new arrivals.");
        const data = (await response.json()) as Book[];
        if (!controller.signal.aborted) setBooks(Array.isArray(data) ? data.slice(0, 6) : []);
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
          toast.error("New arrivals are unavailable right now — you can still browse all books.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadNewArrivals();
    return () => controller.abort();
  }, []);

  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<div className="h-72 w-full bg-muted md:h-96" aria-hidden="true" />}>
        <HomeSlider />
      </Suspense>

      <MotionReveal>
        <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">New Arrivals</h1>
              <p className="mt-1 text-muted-foreground">
                The six most recent books added to the BookNook shelf.
              </p>
            </div>
            <Link href="/books" className={buttonVariants({ variant: "outline" })}>
              See All Books
            </Link>
          </div>

          {loading ? (
            <div className="flex min-h-48 items-center justify-center" role="status" aria-label="Loading">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : failed ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                New arrivals are unavailable right now. The library is still worth a look.
              </CardContent>
            </Card>
          ) : books.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                No books have been added yet. Be the first to share one!
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {books.map((book, index) => (
                <MotionReveal
                  key={book._id ?? `${book.title}-${index}`}
                  className="h-full"
                >
                  <Card className="flex h-full flex-col overflow-hidden">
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
                      <Badge variant="secondary" className="w-fit">{book.category}</Badge>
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
                </MotionReveal>
              ))}
            </div>
          )}

          <div className="mt-8 flex justify-center">
            <Link href="/books" className={buttonVariants()}>
              See All Books
            </Link>
          </div>
        </section>
      </MotionReveal>

      <MotionReveal>
        <section className="border-t bg-muted/40 py-14">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-2xl font-semibold tracking-tight">How Borrowing Works</h2>
            <p className="mt-1 text-muted-foreground">
              Three small steps between you and your next read.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {borrowSteps.map((step, index) => (
                <Card key={step.title} className="h-full">
                  <CardHeader>
                    <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <step.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-lg">
                      <span className="mr-2 text-muted-foreground">0{index + 1}</span>
                      {step.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="leading-6">{step.text}</CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </MotionReveal>

      <MotionReveal>
        <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight">Why Readers Love BookNook</h2>
          <p className="mt-1 text-muted-foreground">
            A lightweight library that keeps good books moving between readers.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {readerHighlights.map((item) => (
              <Card key={item.title} className="h-full">
                <CardHeader className="flex-row items-start gap-3 space-y-0">
                  <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                    <CardDescription className="mt-1 leading-6">{item.text}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <Link href="/books" className={buttonVariants({ size: "lg" })}>
              Start Exploring
            </Link>
          </div>
        </section>
      </MotionReveal>
    </div>
  );
}